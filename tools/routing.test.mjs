import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { routeBrief } from '../skills/motion-skills/scripts/route-skills.mjs';
import { resolveSkills } from '../skills/motion-skills/scripts/resolve-skills.mjs';
import { syncMasterResources } from './sync-master-resources.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(root, 'catalog.json'), 'utf8'));
const available = catalog.skills.map(item => ({ id: item.id, installed: true, status: 'installed', path: join(root, item.path, 'SKILL.md') }));
const asset = (type, status = 'available') => ({ id: type, type, status });
const route = brief => routeBrief(brief, catalog, available);

function directorSectionIds(source) {
  const ids = [];
  let fence = null;
  for (const line of source.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      continue;
    }
    if (marker) { fence = marker[1]; continue; }
    const heading = line.match(/^#+ (.+)$/);
    if (heading) ids.push(heading[1].toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-'));
    const anchor = line.match(/^ {0,3}<a id=(["'])([^"']+)\1><\/a>[ \t]*$/);
    if (anchor) ids.push(anchor[2]);
  }
  return ids;
}

test('director section validation accepts explicit anchors but not fenced examples', () => {
  const source = "## Existing heading\n<a id=\"lyric-cues\"></a>\n<a id='groove'></a>\n```html\n<a id=\"example-only\"></a>\n## Example heading\n```\n~~~md\n<a id=\"tilde-example\"></a>\n~~~\n## After fence";
  assert.deepEqual(directorSectionIds(source), ["existing-heading","lyric-cues","groove","after-fence"]);
  assert(!directorSectionIds(source).includes('missing-section'));
});

test('open briefs avoid electric tech-blue cityscapes and retain explicit art direction', () => {
  for (const prompt of ['做一个酷炫的 MV', 'Make a spectacular music video', '重新做一遍']) {
    assert.match(route({prompt}).note, /tech-blue cityscapes unless explicitly requested/);
  }
  const art_direction = 'electric blue skyline at night';
  const choice = route({prompt: 'Keep this location', art_direction});
  assert.equal(choice.art_direction, art_direction);
  assert.doesNotMatch(choice.note, /tech-blue cityscapes/);
  assert.doesNotMatch(route({prompt: 'MV', mode: 'score-existing'}).note, /tech-blue cityscapes/);
});

const decoration = /art captions|coded compositing|kinetic-lyrics|lyric-poster|animated lyric captions|coded effect/;

test('production starts with a change the viewer can follow, including styled and quiet films', () => {
  for (const brief of [
    {prompt: '做一支安静的微电影'}, {prompt: '做一支好看的解说视频'}, {style: '折纸'},
    {art_direction: 'a tactile close-up'}, {reduced_motion: true}, {goals: ['video-art']},
  ]) {
    const {note} = route(brief);
    assert.match(note, /one conversational sentence.*understanding or feelings.*detail/);
    assert.match(note, /Rework.*emotional thread.*first hearing.*Drop effects.*expression-review\.md#emotion/);
    assert.doesNotMatch(note, decoration);
  }
  for (const mode of ['score-existing', 'publish-existing', 'preview-existing', 'list', 'create-skill']) {
    const {note} = route({mode, prompt: '实拍宣传片，加艺术字幕和代码合成'});
    assert.doesNotMatch(note, /#emotion|screen-footage/);
    assert.doesNotMatch(note, decoration);
  }
});

test('accessibility, art captions and compositing are independent requests', () => {
  for (const prompt of ['保留无障碍字幕，不要太多特效', '不要艺术字幕，保留无障碍字幕', 'No art captions, keep closed captions']) {
    const {note} = route({prompt});
    assert.match(note, /accessibility captions/);
    assert.doesNotMatch(note, decoration);
  }
  for (const prompt of ['不要字幕和特效', '只要纯实拍', '少特效', 'MV without text or effects',
    '不要艺术字幕和代码合成', 'Make a film without VFX', 'caption-free film', '做一个视频，保留对白字幕']) {
    assert.doesNotMatch(route({prompt}).note, decoration, prompt);
  }
  const type = route({prompt: '艺术字幕，不加特效'}).note;
  assert.match(type, /still art captions/);
  assert.doesNotMatch(type, /coded compositing/);
  const effect = route({prompt: '无字幕，用代码合成'}).note;
  assert.match(effect, /coded compositing/);
  assert.doesNotMatch(effect, /art captions/);
  assert.match(route({art_direction: 'art captions and coded compositing', reduced_motion: true}).note,
    /still art captions.*without extra motion/);
  assert.match(route({prompt: '加艺术字幕，少用特效'}).note, /still art captions/);
  assert.doesNotMatch(route({prompt: '艺术字幕', art_direction: 'text-free'}).note, decoration);
  assert.doesNotMatch(route({prompt: '艺术字幕', avoid_skills: ['soft-type-reveals']}).note, decoration);
});

test('suggest sourcing before the edit without authorizing media or overriding a brief', () => {
  for (const prompt of ['做支文旅宣传片', '用真实素材剪个 MV', '用现场声拍手艺人', 'Make a travel film']) {
    const result = route({ prompt });
    assert.match(result.note, /sound-led montage first/);
    assert.doesNotMatch(result.note, /lyric-poster/);
    assert.deepEqual(result.proposals, []);
  }
  for (const prompt of ['仅用本地素材剪中国宣传片', 'Make a travel film offline', '别联网，找真实素材做MV']) {
    const {note} = route({ prompt });
    assert.match(note, /local recordings only/);
    assert.doesNotMatch(note, /#source-real-material/);
  }
  const wish = { prompt: '城市形象片', goals: ['video-art'], assets: [asset('source-video', 'planned')] };
  assert.equal(route(wish).blocked_goals[0].goal, 'video-art');
  assert.match(route(wish).note, /Find real footage/);
  assert.match(route({prompt: '做一支实拍短片'}).note, /screen-footage/);
  assert.match(route(wish).note, /stock clichés.*prior use.*recent captures.*language region.*archives/);
  assert.match(route({style: 'sound-led montage'}).note, /#source-real-material/);
  for (const change of [
    { style: '折纸' }, { art_direction: 'one continuous take' }, { avoid_skills: ['adaptive-video-art'] },
    { prompt: '纯动画文旅短片' }, { prompt: '不要实拍的文旅片' }, { prompt: '静音城市宣传片' },
    { prompt: 'a travel film without real footage' }, { prompt: '更新motion skill，增加真实素材搜索' },
    { prompt: '这种风格看腻了，重做文旅片' }, { mode: 'score-existing' }, { mode: 'publish-existing' },
    { mode: 'preview-existing' }, { mode: 'create-skill' },
  ]) assert.doesNotMatch(route({ ...wish, ...change }).note, /sound-led montage/, JSON.stringify(change));
  assert.doesNotMatch(routeBrief(wish, catalog, []).note, /sound-led montage/);
});

test('open MVs keep source constraints without assuming lyrics or effects', () => {
  for (const prompt of ['做一个酷炫的ＭＶ', '给这首日语歌做MV，要酷', 'Make a music video', '用真实素材剪个 MV',
    '无字版 MV', 'a film without any on-screen text', '实拍 MV', '给纯音乐做MV', '唱得很轻，做一支好看的MV']) {
    const result = route({ prompt });
    assert.doesNotMatch(result.note, decoration, prompt);
    assert.deepEqual(result.proposals, []);
    assert(result.requirements.some(item => item.includes('primary scene')));
  }
  const mv = {prompt: '只用本地素材做MV'};
  assert.match(route(mv).note, /Stay offline/);
  const planned = route({...mv, goals: ['video-art'], assets: [asset('source-video', 'planned')]});
  assert.match(planned.note, /Stay offline/);
  assert.doesNotMatch(planned.note, decoration);
  assert.equal(planned.blocked_goals[0].goal, 'video-art');
});

test('pair animated lyrics with real imagery only when both are requested', () => {
  const mv = {prompt: '只用本地素材做实拍 MV，配动态歌词'};
  const result = route(mv);
  assert.match(result.note, /Stay offline.*animated lyric captions.*photoreal.*sung syllable.*#hybrid-vocal-mv/);
  assert.doesNotMatch(result.note, /coded compositing|lyric-poster/);
  assert.deepEqual(result.proposals, []);
  assert.match(route({prompt: 'Live-action music video with animated lyrics and coded compositing'}).note,
    /coded compositing.*#hybrid-vocal-mv/);
  for (const change of [
    {prompt: '给纯音乐做实拍MV，配动态歌词'}, {prompt: '纯实拍 MV，动态歌词'}, {prompt: '动态歌词 MV，不要实拍'},
    {prompt: '写实 MV，动态歌词，无字幕'}, {prompt: '写实 MV，动态歌词，不加特效'}, {prompt: '实拍 MV，低动态，动态歌词'},
    {prompt: 'instrumental live-action music video with animated lyrics'}, {prompt: '做实拍歌词海报MV'},
    {avoid_skills: ['adaptive-video-art']}, {avoid_skills: ['soft-type-reveals']},
    {style: '折纸'}, {art_direction: 'ink'}, {reduced_motion: true}, {mode: 'score-existing'},
    {goals: ['lyric-poster']}, {mode: 'preview-existing'}, {mode: 'publish-existing'},
  ]) assert.doesNotMatch(route({...mv, ...change}).note, /#hybrid-vocal-mv/, JSON.stringify(change));
  assert.doesNotMatch(routeBrief(mv, catalog, []).note, /#hybrid-vocal-mv/);
});

test('timed lyrics and lyric posters follow distinct requests and respect exclusions', () => {
  for (const prompt of ['给这首歌做动态歌词', 'Make a punchy lyric video', '做歌词字幕特效', '做 MV 配歌词动画']) {
    const result = route({ prompt });
    assert.match(result.note, /#plan-a-phrase/);
    assert.doesNotMatch(result.note, /lyric-poster|#hybrid-vocal-mv|coded compositing/);
    assert.deepEqual(result.proposals, []);
    assert(result.requirements.some(item => item.includes('primary scene')));
  }
  const mv = { prompt: '做一个歌词海报ＭＶ' };
  assert.match(route(mv).note, /#lyric-posters/);
  assert.match(route({prompt: 'Make a lyric poster'}).note, /#lyric-posters/);
  for (const change of [
    { style: '折纸' }, { art_direction: 'one continuous take' }, { reduced_motion: true },
    { avoid_skills: ['soft-type-reveals'] }, { goals: ['subtitle-collage'] },
    { mode: 'score-existing' }, { mode: 'preview-existing' }, { mode: 'publish-existing' },
    { prompt: '做无字幕MV' }, { prompt: 'MV不需要歌词' }, { prompt: '无人声MV' },
    { prompt: '给这首歌做MV，不加特效' }, { prompt: 'live-action only music video' }, { prompt: 'MV，别用大字' },
    { prompt: '不要歌词海报' }, { prompt: 'Music video without animated lyrics' }, { prompt: 'instrumental music video' },
    { prompt: '这个画风看腻了，重做MV' }, { prompt: '更新motion skills，奖励这种MV风格' },
    { prompt: 'A typographic logo' },
  ]) assert.doesNotMatch(route({ ...mv, ...change }).note, decoration, JSON.stringify(change));
  assert.doesNotMatch(routeBrief(mv, catalog, []).note, decoration);
});

test('the lyric-poster goal can lead a film while preserving audio checks and exclusions', () => {
  const brief = { goals: ['lyric-poster', 'soundtrack'] };
  const result = route(brief);
  assert.deepEqual(ids(result), ['soft-type-reveals']);
  assert.equal(result.proposals[0].candidates[0].role, 'primary');
  assert.deepEqual(result.requirements, []);
  assert.deepEqual(result.blocked_goals.map(item => item.goal), ['soundtrack']);
  assert.deepEqual(ids(route({ ...brief, avoid_skills: ['soft-type-reveals'] })), []);
  assert.deepEqual(ids(route({ ...brief, mode: 'score-existing', assets: [asset('finished-video')] })), ['motion-soundtrack']);
});

test('style fatigue changes staging advice while keeping explicit direction and workflow', () => {
  assert.match(route({prompt: 'Make a striking opener'}).note, /gold silhouettes/);
  for (const prompt of ['这套画风我已经看腻了', '看腻了这种拍法', 'I am tired of the same look']) {
    const art_direction = 'hand-cut paper in side light';
    const result = route({prompt, art_direction});
    assert.equal(result.mode, 'produce');
    assert.equal(result.art_direction, art_direction);
    assert.match(result.note, /viewpoint.*#style-fatigue/);
    assert.doesNotMatch(result.note, /gold silhouettes/);
  }
  for (const prompt of ['这个画风还没看腻，沿用', 'I am not tired of this style']) {
    assert.doesNotMatch(route({prompt}).note, /#style-fatigue/);
  }
  assert.doesNotMatch(route({prompt: '看腻了这种画风', mode: 'score-existing'}).note, /#style-fatigue/);
  const author = route({prompt: '改进动画技能，这个套路看腻了'});
  assert.equal(author.mode, 'create-skill');
  assert.doesNotMatch(author.note, /#style-fatigue/);
});

test('reveals and feature annotations require inspected geometry or tracks', () => {
  const goals = ['layer-reveal', 'feature-annotation'];
  assert.deepEqual(route({ goals, assets: [] }).proposals, []);
  assert.deepEqual(route({ goals, assets: [asset('layered-content', 'planned'), asset('tracked-footage', 'planned')] }).proposals, []);
  const result = route({ goals, assets: [asset('layered-content'), asset('subject-model')] });
  assert.deepEqual(ids(result), ['layered-mask-reveal', 'subject-registered-overlays']);
  assert.deepEqual(ids(route({ goals: ['comparison'], assets: [asset('category-measurements')] })), ['synchronized-comparison']);
  assert.deepEqual(ids(route({ goals: ['contrast-boundary'], assets: [] })), []);
  assert.deepEqual(ids(route({ goals: ['contrast-boundary'], assets: [asset('contrast-model')] })), ['figure-ground-inversion']);
});
const ids = result => result.proposals.flatMap(item => item.candidates.map(candidate => candidate.id));

test('logo, hand-drawn interaction and discrete group directions keep separate evidence', () => {
  const cases = [
    [['Logo动画', 'Logo 动画', '字标动效', 'Wordmark_Animation', 'ロゴモーション'], 'curated-media-set', 'palette-led-montage'],
    [['logo motion', 'logo animation'], 'illustrative-media-set', 'palette-led-montage'],
    [['stepped UI feedback', '抽帧交互'], 'ui-model', 'cursor-led-ui-demo'],
    [['低帧率交互', 'low fps interaction'], 'ui-capture', 'cursor-led-ui-demo'],
    [['minimal particle motion', '极简粒子动效'], 'custom-geometry', 'cinematic-point-cloud'],
  ];
  for (const [aliases, type, id] of cases) {
    for (const style of aliases) {
      const brief = { style, assets: [asset(type)] };
      assert.deepEqual(ids(route(brief)), [id]);
      assert.deepEqual(ids(route({ ...brief, avoid_skills: [id] })), []);
      assert.deepEqual(ids(route({ style, assets: [asset(type, 'planned'), asset('source-video')] })), []);
      assert.deepEqual(ids(route({ ...brief, prompt: 'Improve motion skills from this example' })), ['create-motion-skill']);
    }
  }
  const restrained = route({ art_direction: 'less is more', assets: [asset('custom-geometry')] });
  assert.deepEqual(restrained.proposals, []);
  assert.deepEqual(restrained.requirements, []);
});

test('music-led engraving uses a field and leaves footage, sound and authoring distinct', () => {
  const id = 'abstract-field-sculpture';
  for (const style of ['叙事电音MV', '叙事电音 MV', '黑白线场', '水墨线场', '版画 MV', '程序化MV', 'Engraved_Music_Video']) {
    const brief = { style, assets: [asset('custom-geometry')], reduced_motion: true };
    const result = route(brief);
    assert.deepEqual(ids(result), [id]);
    assert.equal(result.proposals[0].goal, 'continuous-form');
    assert.equal(result.reduced_motion, true);
    assert.deepEqual(ids(route({ ...brief, avoid_skills: [id] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('custom-geometry', 'planned'), asset('source-video'), asset('audio')] })), []);
    assert.deepEqual(ids(route({ ...brief, prompt: '更新 motion skills，强化这种风格' })), ['create-motion-skill']);
    assert.deepEqual(ids(route({ ...brief, mode: 'score-existing', assets: [asset('edited-video')] })), ['motion-sound-design']);
  }
  assert.deepEqual(ids(route({ style: '实拍 MV', assets: [asset('source-video')] })), ['adaptive-video-art']);
});

test('photoreal water uses inspected surface geometry and keeps method updates separate', () => {
  for (const style of ['写实水面', '超写实水面', 'photoreal water', 'photorealistic water']) {
    const brief = { style, assets: [asset('custom-geometry')] };
    const result = route(brief);
    assert.deepEqual(ids(result), ['scientific-macro-cinema']);
    assert.equal(result.proposals[0].goal, 'macro-mechanism');
    assert.deepEqual(result.proposals[0].candidates[0].evidence_assets, ['custom-geometry']);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video'), asset('custom-geometry', 'planned')] })), []);
    assert.deepEqual(ids(route({ ...brief, avoid_skills: ['scientific-macro-cinema'] })), []);
    assert.deepEqual(ids(route({ ...brief, prompt: '更新motion skills，加入写实水面制作方法' })), ['create-motion-skill']);
  }
});

test('light sweeps, beat masks and scene controls require inspected layers and keep style separate from authoring', () => {
  const assets = [asset('layered-content')];
  for (const style of ['光束显影', '扫光海报', '扫光显影', 'Light_Sweep_Poster', 'rotating light reveal',
    '蒙版卡点', '遮罩卡点', '分区显色', 'Beat_Synced_Masks', 'mask beats',
    '控件与实景联动', '实景交互', '滑杆变景', '昼夜切换', '日夜切换', 'scene control', 'day-night slider']) {
    const result = route({ style, assets, reduced_motion: true });
    assert.deepEqual(ids(result), ['layered-mask-reveal']);
    assert.equal(result.proposals[0].goal, 'layer-reveal');
    assert.deepEqual(result.proposals[0].candidates[0].evidence_assets, ['layered-content']);
    assert.equal(result.reduced_motion, true);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video'), asset('layered-content', 'planned')] })), []);
    assert.deepEqual(ids(route({ style, assets, avoid_skills: ['layered-mask-reveal'] })), []);
    assert.deepEqual(ids(route({ style, assets, prompt: '继续迭代motion skills' })), ['create-motion-skill']);
  }
});

test('feature tours use UI evidence and keep optional comparisons independent', () => {
  const goals = ['feature-tour', 'comparison'];
  for (const source of ['ui-model', 'ui-capture']) {
    const result = route({ goals, assets: [asset(source)], reduced_motion: true });
    assert.deepEqual(ids(result), ['cursor-led-ui-demo']);
    assert.deepEqual(result.proposals[0].candidates[0].evidence_assets, [source]);
    assert.deepEqual(result.blocked_goals.map(item => item.goal), ['comparison']);
    assert.equal(result.reduced_motion, true);
  }
  const planned = [asset('ui-capture', 'planned'), asset('source-video')];
  assert.deepEqual(ids(route({ goals, assets: planned })), []);
  const assets = [asset('ui-capture'), asset('paired-measurements')];
  assert.deepEqual(ids(route({ goals, assets })), ['cursor-led-ui-demo', 'synchronized-comparison']);
  assert.deepEqual(ids(route({ goals, assets, mode: 'create-skill' })), ['create-motion-skill']);
});

test('local GIF conversion accepts inspected video without publication authorization', () => {
  for (const type of ['source-video', 'edited-video', 'finished-video']) {
    const result = route({ mode: 'preview-existing', assets: [asset(type)], publication_authorized: false });
    assert.deepEqual(ids(result), ['video-gif-preview']);
    assert.deepEqual(result.requirements, []);
    assert.deepEqual(ids(route({ mode: 'preview-existing', assets: [asset(type, 'planned')] })), []);
  }
  assert.deepEqual(ids(route({ goals: ['gif-preview'], assets: [asset('source-video')] })), ['video-gif-preview']);
  assert.deepEqual(ids(route({ requested_skills: ['video-gif-preview'], assets: [asset('finished-video')] })), ['video-gif-preview']);
});

test('GIF preview preserves missing packages, exclusions and workflow boundaries', () => {
  const brief = { mode: 'preview-existing', assets: [asset('finished-video')] };
  assert.deepEqual(ids(route({ ...brief, assets: [] })), []);
  assert.deepEqual(ids(route({ ...brief, avoid_skills: ['video-gif-preview'] })), []);
  assert.deepEqual(ids(routeBrief(brief, catalog, available.filter(item => item.id !== 'video-gif-preview'))), []);
  assert.deepEqual(ids(route({ ...brief, requested_skills: ['github-video-embed'] })), ['video-gif-preview']);
  assert.equal(route({ ...brief, requested_skills: ['github-video-embed'] }).explicit_requests[0].eligible, false);
  assert.deepEqual(ids(route({ ...brief, mode: 'publish-existing', publication_authorized: false })), []);
  assert.deepEqual(ids(route({ ...brief, mode: 'publish-existing', publication_authorized: true })), ['github-video-embed']);
  assert.deepEqual(ids(route({ ...brief, mode: undefined, prompt: '新增一个视频转GIF技能', goals: ['gif-preview'] })), ['create-motion-skill']);
  const production = route({ ...brief, mode: 'produce', requested_skills: ['video-gif-preview'] });
  assert.equal(production.explicit_requests[0].eligible, false);
  const combined = route({ goals: ['video-art', 'gif-preview'], assets: [asset('source-video')] });
  assert.equal(combined.mode, 'produce');
  assert.deepEqual(ids(combined), ['adaptive-video-art']);
  assert.equal(route({ goals: ['video-art'], requested_skills: ['video-gif-preview'], assets: [asset('source-video')] }).mode, 'produce');
});

test('video art requires inspected footage and preserves production-stage boundaries', () => {
  for (const type of ['source-video', 'edited-video', 'finished-video']) {
    assert.deepEqual(ids(route({ goals: ['video-art'], assets: [asset(type)] })), ['adaptive-video-art']);
    assert.deepEqual(ids(route({ goals: ['video-art'], assets: [asset(type, 'planned')] })), []);
  }
  for (const style of ['视频艺术化', '普通视频艺术加工', 'adaptive video art',
    '实拍 MV', '实拍MV', '胶片感 MV', '双重曝光 MV', 'live-action music video',
    '倒影跟踪', '瞳孔倒影', 'tracked reflections',
    '抽帧蒙太奇', '抽帧 MV', '抽帧MV', '定格拼贴', 'stepped montage',
    '声画蒙太奇', '声音驱动蒙太奇', '实拍声画蒙太奇', '实拍文旅', 'sound-led montage', 'sound-driven montage']) {
    assert.deepEqual(ids(route({ style, assets: [] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video', 'planned')] })), []);
    const result = route({ style, assets: [asset('source-video')] });
    assert.deepEqual(ids(result), ['adaptive-video-art']);
    assert.deepEqual(result.requirements, []);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video')], avoid_skills: ['adaptive-video-art'] })), []);
  }
  assert.deepEqual(ids(route({ goals: ['video-art'], assets: [] })), []);
  assert.deepEqual(ids(route({ prompt: '新增一个普通视频艺术加工技能', goals: ['video-art'], assets: [asset('source-video')] })), ['create-motion-skill']);
  assert.deepEqual(ids(route({ mode: 'publish-existing', goals: ['video-art'], assets: [asset('finished-video')], publication_authorized: true })), ['github-video-embed']);
  assert.deepEqual(ids(route({ mode: 'score-existing', goals: ['video-art'], assets: [asset('finished-video')] })), []);
});

test('parameter-panel directions require an inspected model and preserve exclusions', () => {
  for (const style of ['科学小多图', '参数联动', '同步参数面板', 'mathematical small multiples', 'parameter-linked panels']) {
    assert.deepEqual(ids(route({ style, assets: [] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('equation-model', 'planned')] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('equation-model')] })), ['synchronized-comparison']);
    assert.deepEqual(ids(route({ style, assets: [asset('equation-model')], avoid_skills: ['synchronized-comparison'] })), []);
  }
  assert.deepEqual(ids(route({ goals: ['comparison'], assets: [asset('equation-model')] })), ['synchronized-comparison']);
});

test('representation, material and gesture methods retain their inspected prerequisites', () => {
  const goals = ['representation-change', 'material-event', 'gesture-response'];
  assert.deepEqual(ids(route({ goals, assets: [] })), []);
  assert.deepEqual(ids(route({ goals, assets: [asset('representation-map'), asset('material-event'), asset('gesture-field')] })),
    ['representation-flow', 'material-event-cinema', 'abstract-field-sculpture']);
});

test('a soundtrack composes with visual methods and remains audio in an existing edit', () => {
  const combined = route({ goals: ['representation-change', 'soundtrack'], assets: [asset('representation-map'), asset('production-plan')] });
  assert.deepEqual(ids(combined), ['representation-flow', 'motion-soundtrack']);
  assert.deepEqual(combined.requirements, []);
  const brief = { mode: 'score-existing', goals: ['soundtrack'], assets: [asset('finished-video')], requested_skills: ['representation-flow'] };
  const scored = route(brief);
  assert.deepEqual(ids(scored), ['motion-soundtrack']); assert.deepEqual(scored.requirements, []);
  assert.equal(scored.explicit_requests[0].eligible, false);
  const blocked = route({ ...brief, assets: [asset('finished-video', 'planned')] });
  assert.deepEqual(ids(blocked), []); assert.ok(blocked.requirements.length);
  assert.deepEqual(ids(route({ ...brief, avoid_skills: ['motion-soundtrack'] })), []);
});

test('different products route from editorial goals and evidence, preserving goal order', () => {
  const compare = route({ goals: ['interaction', 'comparison'], assets: [asset('ui-capture'), asset('paired-measurements')] });
  const explain = route({ goals: ['spatial-navigation', 'mechanism'], assets: [asset('semantic-map'), asset('equation-model')] });
  const feedback = route({ goals: ['interaction-feedback'], assets: [asset('feedback-events')] });
  const montage = route({ goals: ['visual-coherence'], assets: [asset('curated-media-set')] });
  assert.deepEqual(ids(compare), ['cursor-led-ui-demo', 'synchronized-comparison']);
  assert.deepEqual(ids(explain), ['semantic-atlas-camera', 'causal-scan-trace']);
  assert.deepEqual(ids(feedback), ['reactive-icon-field']);
  assert.deepEqual(ids(montage), ['palette-led-montage']);
});

test('missing and planned evidence never produces a comparison or a generic hero', () => {
  for (const assets of [[], [asset('paired-measurements', 'planned')]]) {
    const result = route({ goals: ['comparison'], assets });
    assert.deepEqual(ids(result), []);
    assert.equal(result.blocked_goals[0].goal, 'comparison');
    assert(result.requirements.some(item => item.includes('primary scene')));
  }
});

test('production cannot select publication through an explicit child request', () => {
  const result = route({ goals: ['interaction'], assets: [asset('ui-capture'), asset('finished-video')], requested_skills: ['github-video-embed'] });
  assert.deepEqual(ids(result), ['cursor-led-ui-demo']);
  assert.equal(result.explicit_requests[0].eligible, false);
});

test('existing-film delivery requires authorization and never routes visual production', () => {
  const brief = { mode: 'publish-existing', goals: ['abstract-identity'], assets: [asset('finished-video'), asset('custom-geometry')] };
  assert.deepEqual(ids(route(brief)), []);
  assert.deepEqual(ids(route({ ...brief, publication_authorized: true })), ['github-video-embed']);
  assert.deepEqual(ids(route({ ...brief, assets: [], publication_authorized: true })), []);
});

test('existing-GIF delivery uses the Release workflow after authorization', () => {
  const brief = { mode: 'publish-existing', assets: [asset('finished-gif')] };
  assert.deepEqual(ids(route(brief)), []);
  assert.deepEqual(ids(route({ ...brief, publication_authorized: true })), ['github-video-embed']);
  assert.deepEqual(ids(route({ ...brief, assets: [asset('finished-gif', 'planned')], publication_authorized: true })), []);
});

test('missing packages and exclusions remain visible without silent fallback', () => {
  const brief = { goals: ['interaction'], assets: [asset('ui-capture')], requested_skills: ['cursor-led-ui-demo'] };
  const missing = available.map(item => item.id === 'cursor-led-ui-demo' ? { ...item, installed: false, status: 'missing', path: null } : item);
  assert.deepEqual(ids(routeBrief(brief, catalog, missing)), []);
  const result = route({ ...brief, avoid_skills: ['cursor-led-ui-demo'] });
  assert.deepEqual(ids(result), []);
  assert.equal(result.explicit_requests[0].eligible, false);
});

test('supporting typography cannot supply an entire product narrative', () => {
  const result = route({ goals: ['typography'], reduced_motion: true });
  assert.deepEqual(ids(result), ['soft-type-reveals']);
  assert.equal(result.reduced_motion, true);
  assert(result.requirements.some(item => item.includes('primary scene')));
});

test('unknown goals and invalid inputs do not silently become stock scenes', () => {
  assert.deepEqual(ids(route({ goals: ['unknown-goal'] })), []);
  assert.throws(() => route({ goals: 'comparison' }), /goals/);
  assert.throws(() => route({ publication_authorized: 'yes' }), /boolean/);
  assert.throws(() => route({ assets: [asset('ui-capture'), asset('ui-capture')] }), /Duplicate/);
});

test('discovery handles renamed packages and refuses duplicate identities', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-discovery-'));
  const write = (folder, name) => {
    mkdirSync(join(dir, folder), { recursive: true });
    writeFileSync(join(dir, folder, 'SKILL.md'), `---\nname: ${name}\ndescription: Local test\n---\n`);
  };
  try {
    write('skill-renamed', 'cursor-led-ui-demo');
    write('uninstalled/skill-disabled', 'semantic-atlas-camera');
    let found = resolveSkills(catalog, dir);
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').installed, true);
    assert.equal(found.find(item => item.id === 'semantic-atlas-camera').status, 'missing');
    write('cursor-led-ui-demo', 'cursor-led-ui-demo');
    found = resolveSkills(catalog, dir);
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').status, 'ambiguous');
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').path, null);
    assert.throws(() => resolveSkills({ skills: [{ id: '../escape' }] }, dir), /Invalid/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('Ada promo direction is available from the director alone', () => {
  for (const brief of [
    { prompt: '做Ada风格宣传片' }, { prompt: '给我的应用做 Ａｄａ 风格短片' },
    { prompt: 'Make an Ada-style promo for a loom' }, { prompt: '拍一支 Ada 宣传片风格的视频' },
    { style: 'Ada' }, { style: 'ada-promo' }, { art_direction: 'Ada 风格' },
  ]) {
    const result = route(brief);
    assert.match(result.note, /references\/ada-promo\.md/);
    assert.doesNotMatch(result.note, /Where the look is open/);
    assert.deepEqual(result.requirements, []);
    assert.equal(result.art_direction, brief.art_direction || 'Ada');
  }
  const combined = route({ prompt: '做Ada风格宣传片', goals: ['typography'], reduced_motion: true });
  assert.deepEqual(ids(combined), ['soft-type-reveals']);
  assert.equal(combined.reduced_motion, true);
  assert.match(combined.note, /locked camera/);
});

test('Ada is opt-in and leaves explicit alternatives and other stages alone', () => {
  for (const prompt of [
    '用 Ada 编程语言做个宣传片', 'Ada Lovelace video', 'Canada-style promo',
    '不要用Ada风格宣传片', 'Make a promo without Ada style', 'Explain Ada style conventions',
    '宣传片', '做一个 Fable 风格的宣传片',
  ]) assert.doesNotMatch(route({ prompt }).note, /ada-promo/);
  for (const extra of [
    { style: 'fable' }, { art_direction: 'documentary' }, { mode: 'create-skill' },
    { mode: 'score-existing' }, { mode: 'publish-existing' }, { mode: 'preview-existing' },
  ]) assert.doesNotMatch(route({ prompt: '做Ada风格宣传片', ...extra }).note, /ada-promo/);
});

test('the exact Fable request and explicit aliases select the new style', () => {
  for (const brief of [
    { prompt: '做一个 fable 宣传片风格的视频' },
    { prompt: '给这个产品做 Fable 风格宣传片' },
    { prompt: 'Make a Fable-style promo for this project' },
    { style: 'fable' }, { style: 'fable-promo' }, { style: 'Fable 宣传片风格' },
  ]) assert.deepEqual(ids(route(brief)), ['fable-promo']);
  const explicit = route({ requested_skills: ['fable-promo'] });
  assert.equal(explicit.explicit_requests[0].eligible, true);
});

test('a requested Fable style composes with evidence-based child goals', () => {
  const result = route({ prompt: '做一个 fable 宣传片风格的视频', goals: ['mechanism', 'typography'], assets: [asset('process-trace')] });
  assert.deepEqual(ids(result), ['fable-promo', 'causal-scan-trace', 'soft-type-reveals']);
});

test('unrelated names, negative requests and excluded Fable packages do not select it', () => {
  for (const prompt of ['Make a video about the Fable compiler', '做一个宣传片', '不要做 Fable 风格的视频', 'Make a promo without Fable style', 'Explain the Fable compiler']) {
    assert.deepEqual(ids(route({ prompt })), []);
  }
  assert.deepEqual(ids(route({ style: 'unknown-style' })), []);
  const excluded = route({ style: 'fable', avoid_skills: ['fable-promo'] });
  assert.deepEqual(ids(excluded), []);
  assert.equal(excluded.blocked_goals[0].candidates[0].eligible, false);
  const absent = available.map(item => item.id === 'fable-promo' ? { ...item, installed: false, status: 'missing', path: null } : item);
  assert.deepEqual(ids(routeBrief({ style: 'fable' }, catalog, absent)), []);
});

test('style requests cannot turn existing-video delivery into production', () => {
  const result = route({ mode: 'publish-existing', prompt: '做一个 fable 宣传片风格的视频', assets: [asset('finished-video')], publication_authorized: true });
  assert.deepEqual(ids(result), ['github-video-embed']);
  assert.throws(() => route({ style: ['fable'] }), /style must be a string/);
  assert.throws(() => route({ prompt: {} }), /prompt must be a string/);
});

test('reusable-skill requests select authoring without routing product production', () => {
  for (const brief of [
    { mode: 'create-skill' },
    { prompt: '从这个视频提取一个独立技能' },
    { prompt: '新增一个动效技能' },
    { prompt: 'Create a reusable motion skill from this clip' },
    { prompt: 'Turn this reference into a new animation skill' },
    { requested_skills: ['create-motion-skill'] },
    { goals: ['create-motion-skill'] },
  ]) {
    const result = route(brief);
    assert.equal(result.mode, 'create-skill');
    assert.deepEqual(ids(result), ['create-motion-skill']);
    assert.equal(result.proposals[0].candidates[0].role, 'author');
    assert.deepEqual(result.requirements, []);
  }
});

test('authoring inference respects exclusions, negation and explicit task stages', () => {
  for (const prompt of [
    '用这个技能制作一个视频', '使用视频制作技能做一个宣传片',
    'Create a video using this skill', '不要创建新技能，给产品做一个视频',
    'Do not create a new motion skill; make a video',
  ]) assert.equal(route({ prompt }).mode, 'produce');
  const excluded = route({ mode: 'create-skill', avoid_skills: ['create-motion-skill'] });
  assert.deepEqual(ids(excluded), []);
  assert(excluded.requirements.includes('Excluded by the brief'));
  const absent = available.map(item => item.id === 'create-motion-skill' ? { ...item, installed: false, status: 'missing' } : item);
  assert.deepEqual(ids(routeBrief({ mode: 'create-skill' }, catalog, absent)), []);
  const production = route({ mode: 'produce', requested_skills: ['create-motion-skill'] });
  assert.equal(production.explicit_requests[0].eligible, false);
  const delivery = route({ mode: 'publish-existing', prompt: 'create a new motion skill', publication_authorized: true, assets: [asset('finished-video')] });
  assert.deepEqual(ids(delivery), ['github-video-embed']);
  assert.equal(route({ mode: 'list', prompt: '新增一个技能' }).mode, 'list');
});

test('mixed Chinese and English authoring requests preserve negation and explicit modes', () => {
  for (const prompt of ['创建一个新的 motion skill', '创建全新的 motion skills']) {
    const result = route({ prompt });
    assert.equal(result.mode, 'create-skill');
    assert.deepEqual(ids(result), ['create-motion-skill']);
    for (const mode of ['produce', 'list', 'publish-existing']) {
      assert.equal(route({ prompt, mode }).mode, mode);
    }
  }
  for (const prompt of [
    '不要创建新的 motion skill，只做这个视频',
    '不要创建新的 motion skills，只做这个视频',
    '不需要新增 motion skills，请制作视频',
    '创建一个视频，使用 motion skills',
  ]) assert.equal(route({ prompt }).mode, 'produce');
});

function walkFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walkFiles(join(dir, entry.name)) : [join(dir, entry.name)]);
}

function isolatedDirector(name = 'motion-skills') {
  const dir = mkdtempSync(join(tmpdir(), 'motion-single-entry-'));
  const installed = join(dir, name);
  cpSync(join(root, 'skills/motion-skills'), installed, { recursive: true });
  return { dir, installed, resourcesRoot: join(installed, 'resources') };
}

test('the committed offline library matches its authoring packages and catalog', async () => {
  await syncMasterResources({ check: true });
});

test('copying only the director supports listing, routing, helpers and all local references offline', async () => {
  // Rename the package too: hosts may not preserve the original directory name.
  const { dir, installed, resourcesRoot } = isolatedDirector('skill-host-renamed');
  try {
    const listed = JSON.parse(execFileSync(process.execPath, [join(installed, 'scripts/list-skills.mjs')], { cwd: dir, encoding: 'utf8' }));
    assert.deepEqual(listed.map(item => item.id), catalog.skills.filter(item => item.kind !== 'orchestrator').map(item => item.id));
    assert(listed.every(item => item.installed && item.status === 'bundled' && item.source === 'bundled'));
    assert.deepEqual(walkFiles(installed).filter(path => path.endsWith(`${sep}SKILL.md`)), [join(installed, 'SKILL.md')]);
    assert.equal(walkFiles(resourcesRoot).filter(path => path.includes(`${sep}agents${sep}`)).length, 0);
    const briefPath = join(dir, 'brief.json');
    writeFileSync(briefPath, JSON.stringify({ goals: ['interaction'], assets: [asset('ui-model')] }));
    const routed = JSON.parse(execFileSync(process.execPath, [join(installed, 'scripts/route-skills.mjs'), briefPath], { cwd: dir, encoding: 'utf8' }));
    assert.deepEqual(ids(routed), ['cursor-led-ui-demo']);
    const selected = routed.proposals[0].candidates[0];
    assert.equal(selected.path, join(resourcesRoot, 'techniques/cursor-led-ui-demo/REFERENCE.md'));
    assert.equal(selected.package_root, dirname(selected.path));
    const helper = await import(pathToFileURL(join(selected.package_root, 'scripts/ui-demo.mjs')));
    const tour = routeBrief({ goals: ['feature-tour'], assets: [asset('ui-model')] }, catalog, listed);
    assert.deepEqual(ids(tour), ['cursor-led-ui-demo']);
    const guide = join(selected.package_root, 'references/feature-tour.md');
    assert.match(readFileSync(guide, 'utf8'), /planFeatureCuts/);
    assert.equal(helper.planFeatureCuts({
      fps: 24, marks: [0, 1], shots: [{ id: 'overview', endMark: 1, holdFrames: 24 }],
    })[0].readableUntil, 24);
    assert.deepEqual(helper.cursorPoint(0.5, { start: 0, duration: 1, from: [0, 0], to: [1, 1] }), [0.5, 0.5]);
    assert(readFileSync(join(selected.package_root, 'assets/templates/reference.svg'), 'utf8').includes('<svg'));
    const identity = routeBrief({ style: '字标动效', assets: [asset('illustrative-media-set')] }, catalog, listed);
    const markRoot = identity.proposals[0].candidates[0].package_root;
    const logo = await import(pathToFileURL(join(markRoot, 'scripts/logo-motion.mjs')));
    assert.match(readFileSync(join(markRoot, 'references/logo-motion.md'), 'utf8'), /traceStroke/);
    assert.deepEqual(logo.traceStroke([[0, 0], [4, 0]], 0.5).tip, [2, 0]);
    assert.match(readFileSync(join(selected.package_root, 'references/stepped-feedback.md'), 'utf8'), /reactionTicks/);
    assert.deepEqual(helper.reactionTicks(1, { motion: [[0, 0.5]], motionHz: 6 }), { motionTick: 3, accentTick: 0 });
    const poster = routeBrief({ style: '扫光海报', assets: [asset('layered-content')] }, catalog, listed);
    const maskRoot = poster.proposals[0].candidates[0].package_root;
    const masks = await import(pathToFileURL(join(maskRoot, 'scripts/coverage.mjs')));
    assert.match(readFileSync(join(maskRoot, 'references/light-sweep.md'), 'utf8'), /rotatingSweep/);
    assert.equal(masks.rotatingSweep({ pivot: [0, 0], phase: 0, halfAngle: 0.4 })(1, 0), 1);
    assert.deepEqual(masks.longestClearHold([0.2, 0, 0]), { startFrame: 1, frames: 2 });
    const water = routeBrief({ style: '写实水面', assets: [asset('custom-geometry')] }, catalog, listed);
    const waterRoot = water.proposals[0].candidates[0].package_root;
    assert.ok(statSync(join(waterRoot, 'references/water-surface.md')).isFile());
    for (const name of ['render-water.sh', 'water.cpp', 'water_ambience.py']) {
      assert.ok(statSync(join(waterRoot, 'scripts', name)).isFile());
    }
    const delivery = listed.find(item => item.id === 'github-video-embed');
    const help = execFileSync('python3', [join(delivery.package_root, 'scripts/video-embed.py'), '--help'], { cwd: dir, encoding: 'utf8' });
    assert.match(help, /usage:/i);
    writeFileSync(briefPath, JSON.stringify({ mode: 'create-skill' }));
    const authoring = JSON.parse(execFileSync(process.execPath, [join(installed, 'scripts/route-skills.mjs'), briefPath], { cwd: dir, encoding: 'utf8' }));
    assert.deepEqual(ids(authoring), ['create-motion-skill']);
    assert(authoring.proposals[0].candidates[0].path.startsWith(resourcesRoot + sep));

    // Every ordinary relative Markdown link and static module dependency must
    // stay inside this copied package; sibling checkouts cannot mask omissions.
    for (const file of walkFiles(installed)) {
      if (!/\.(?:md|mjs|js)$/.test(file)) continue;
      const source = readFileSync(file, 'utf8');
      const targets = file.endsWith('.md')
        ? [...source.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)].map(match => match[1].trim().replace(/^<|>$/g, '').split(/\s+["']/)[0])
        : [...source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["'](\.[^"']+)["']/g)].map(match => match[1]);
      for (const raw of targets) {
        if (/^(?:[a-z]+:|#|\/\/)/i.test(raw)) continue;
        const target = raw.split(/[?#]/)[0];
        if (!target) continue;
        const path = resolve(dirname(file), decodeURIComponent(target));
        assert(path === installed || path.startsWith(installed + sep), `${file}: dependency escapes the installed package: ${raw}`);
        assert(statSync(path), `${file}: missing packaged dependency: ${raw}`);
        // The director routes by section. A valid filename can still hide a stale destination.
        if ((file === join(installed, 'SKILL.md') || file === join(installed, 'references/index.md')) && raw.includes('.md#')) {
          const sections = directorSectionIds(readFileSync(path, 'utf8'));
          assert(sections.includes(decodeURIComponent(raw.split('#')[1])), `Missing director section: ${raw}`);
        }
      }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a term finds a portable reference without an asset brief or a style decision', () => {
  const { dir, installed, resourcesRoot } = isolatedDirector('skill-host-renamed');
  try {
    const find = (...words) => JSON.parse(execFileSync(process.execPath,
      [join(installed, 'scripts/list-skills.mjs'), '--find', ...words], { cwd: dir, encoding: 'utf8' }));
    const id = 'elastic-character-performance';
    const path = join(resourcesRoot, 'techniques', id, 'REFERENCE.md');
    for (const words of [['角色表演'], ['脚滑'], ['MOVING_support'], ['character', 'performance'], [id]]) {
      assert.deepEqual(find(...words), [{ id, status: 'bundled', path }]);
    }
    for (const term of ['倒影', '瞳孔倒影', 'tracked-reflections', '抽帧蒙太奇', 'stepped-montage', '真实素材', '声画蒙太奇', 'sound-led-montage']) {
      assert.deepEqual(find(term).map(row => [row.id, row.status]), [['adaptive-video-art', 'bundled']]);
    }
    for (const term of ['水墨线场', '叙事电音', 'engraved-mv']) {
      assert.deepEqual(find(term).map(row => [row.id, row.status]), [['abstract-field-sculpture', 'bundled']]);
    }
    assert.deepEqual(find('no-such-method'), []);
    assert.deepEqual(find('拟声对话').map(row => row.id), ['motion-sound-design']);
    writeFileSync(path, 'modified');
    const [broken] = find(id);
    assert.equal(broken.status, 'invalid-bundle');
    assert.equal(broken.path, null);
    assert.match(broken.reason, /manifest/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('optional siblings override the offline library but duplicate names stay ambiguous', () => {
  const { dir, resourcesRoot } = isolatedDirector();
  const write = folder => {
    mkdirSync(join(dir, folder), { recursive: true });
    writeFileSync(join(dir, folder, 'SKILL.md'), '---\nname: cursor-led-ui-demo\ndescription: Local test\n---\n');
  };
  const find = () => resolveSkills(catalog, dir, { resourcesRoot }).find(item => item.id === 'cursor-led-ui-demo');
  try {
    assert.equal(find().status, 'bundled');
    write('skill-existing-copy');
    assert.equal(find().status, 'installed');
    assert.equal(find().source, 'sibling');
    assert.equal(find().path, join(dir, 'skill-existing-copy/SKILL.md'));
    write('cursor-led-ui-demo');
    assert.equal(find().status, 'ambiguous');
    assert.equal(find().installed, false);
    assert.equal(find().path, null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('missing, modified, mismatched and unsafe bundled resources never become ready candidates', () => {
  const { dir, resourcesRoot } = isolatedDirector();
  try {
    const script = join(resourcesRoot, 'techniques/cursor-led-ui-demo/scripts/ui-demo.mjs');
    writeFileSync(script, readFileSync(script, 'utf8') + '\n// modified after packaging\n');
    let found = resolveSkills(catalog, dir, { resourcesRoot });
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').status, 'invalid-bundle');
    assert.deepEqual(ids(routeBrief({ goals: ['interaction'], assets: [asset('ui-model')] }, catalog, found)), []);
    rmSync(script);
    found = resolveSkills(catalog, dir, { resourcesRoot });
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').installed, false);
    const manifestPath = join(resourcesRoot, 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const mismatched = structuredClone(catalog);
    mismatched.skills[0].version = '999.0.0';
    assert.throws(() => resolveSkills(mismatched, dir, { resourcesRoot }), /disagree/);
    manifest.techniques[0].files[0].path = '../outside';
    writeFileSync(manifestPath, JSON.stringify(manifest));
    assert.throws(() => resolveSkills(catalog, dir, { resourcesRoot }), /Invalid bundled file/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('named material directions require their actual inspected production inputs', () => {
  const cases = [
    ['折纸', 'paper-fold-engineering', 'fold-plan'],
    ['CLAY STOP MOTION', 'clay-stop-motion', 'pose-design'],
    ['钩针', 'fiber-macro-worlds', 'surface-design'],
    ['透光布料', 'fabric-light-sculpture', 'cloth-layout'],
    ['水墨字形', 'ink-fluid-type', 'glyph-outlines'],
    ['机械装配', 'mechanical-assembly-choreography', 'assembly-model'],
    ['连续飞行', 'continuous-terrain-flight', 'spatial-scene'],
    ['笔触场景', 'painterly-scene-motion', 'subject-model'],
  ];
  for (const [style, id, type] of cases) {
    assert.deepEqual(ids(route({ style })), [], `${style} must not invent production inputs`);
    assert.deepEqual(ids(route({ style, assets: [asset(type, 'planned')] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset(type)] })), [id]);
  }
});

test('a resolved style composes with an explanation and respects exclusions', () => {
  const brief = { style: '折纸', prompt: 'A prior draft used Fable-style video', goals: ['typography'], assets: [asset('fold-plan')] };
  assert.deepEqual(ids(route(brief)), ['paper-fold-engineering', 'soft-type-reveals']);
  assert.deepEqual(ids(route({ ...brief, goals: ['typography', 'style-paper-fold'] })), ['paper-fold-engineering', 'soft-type-reveals']);
  const excluded = route({ ...brief, avoid_skills: ['paper-fold-engineering'] });
  assert.deepEqual(ids(excluded), ['soft-type-reveals']);
  assert(excluded.blocked_goals[0].candidates[0].reasons.includes('Excluded by the brief'));
});

test('an original art direction can own a custom scene and compose with catalog skills', () => {
  const direction = '无对白的慢观察纪录片，混合纸雕与实拍';
  const custom = route({ art_direction: ` ${direction} ` });
  assert.equal(custom.art_direction, direction);
  assert.deepEqual(custom.requirements, []);
  assert.deepEqual(custom.proposals, []);

  const supporting = route({ art_direction: direction, style: '折纸', assets: [asset('fold-plan')] });
  assert.deepEqual(ids(supporting), ['paper-fold-engineering']);
  assert.deepEqual(supporting.requirements, []);

  const blocked = route({ art_direction: direction, style: '折纸' });
  assert.equal(blocked.blocked_goals[0].reason, 'No ready candidate');
  assert.throws(() => route({ art_direction: ' ' }), /nonempty string/);
});

test('an unknown or ambiguous style remains unresolved even with supporting goals', () => {
  const unknown = route({ style: 'unregistered-style', goals: ['typography'] });
  assert(unknown.requirements.some(item => item.includes('Unknown explicit style')));
  const ambiguousCatalog = structuredClone(catalog);
  for (const id of ['paper-fold-engineering', 'clay-stop-motion']) {
    ambiguousCatalog.skills.find(item => item.id === id).style_aliases.push('shared-alias');
  }
  const ambiguous = routeBrief({ style: 'shared-alias', assets: [asset('fold-plan'), asset('pose-design')] }, ambiguousCatalog, available);
  assert.deepEqual(ids(ambiguous), []);
  assert(ambiguous.requirements.some(item => item.includes('Ambiguous explicit style')));
});

test('all registered style directions remain production-only during delivery', () => {
  for (const style of ['折纸', '黏土', 'process-to-film', 'unregistered-style']) {
    const result = route({ mode: 'publish-existing', style, assets: [asset('finished-video')], publication_authorized: true });
    assert.deepEqual(ids(result), ['github-video-embed']);
    assert.deepEqual(result.requirements, []);
  }
});

test('sound design routes with inspected timing assets without becoming a visual style', () => {
  const ready = route({ goals: ['style-fable', 'voiceover'], assets: [asset('production-plan')] });
  assert.deepEqual(ids(ready), ['fable-promo', 'motion-sound-design']);
  assert.equal(ready.proposals[1].candidates[0].role, 'audio');
  assert.deepEqual(ids(route({ goals: ['sound-design'], assets: [asset('production-plan', 'planned')] })), []);
  assert.deepEqual(ids(route({ goals: ['sound-design'], assets: [asset('production-plan')], avoid_skills: ['motion-sound-design'] })), []);
  assert.deepEqual(ids(route({ style: 'motion-sound-design', assets: [asset('production-plan')] })), []);
});

test('scoring an existing picture selects audio without requiring a new primary scene', () => {
  const result = route({ mode: 'score-existing', assets: [asset('edited-video')], style: 'fable', requested_skills: ['fable-promo', 'github-video-embed'] });
  assert.deepEqual(ids(result), ['motion-sound-design']);
  assert.deepEqual(result.requirements, []);
  assert(result.explicit_requests.every(item => !item.eligible));
  assert.equal(result.proposals[0].candidates[0].role, 'audio');
  assert(route({ mode: 'score-existing', assets: [asset('production-plan')] }).requirements.some(item => item.includes('inspected')));
  assert.deepEqual(ids(route({ mode: 'score-existing', goals: ['interaction'], assets: [asset('edited-video'), asset('ui-capture')] })), []);
  assert.deepEqual(ids(route({ mode: 'score-existing', assets: [asset('edited-video')], avoid_skills: ['motion-sound-design'] })), []);
});

test('delivery and authoring remain separate from scoring a finished film', () => {
  assert.deepEqual(ids(route({ mode: 'publish-existing', goals: ['sound-design'], publication_authorized: true, assets: [asset('finished-video')] })), ['github-video-embed']);
  assert.deepEqual(ids(route({ mode: 'create-skill', goals: ['voiceover'], assets: [asset('finished-video')] })), ['create-motion-skill']);
  const requested = route({ mode: 'score-existing', assets: [asset('finished-video')], requested_skills: ['motion-sound-design'] });
  assert.equal(requested.explicit_requests[0].eligible, true);
  const missing = available.map(item => item.id === 'motion-sound-design' ? { ...item, installed: false, status: 'missing' } : item);
  assert.deepEqual(ids(routeBrief({ mode: 'score-existing', assets: [asset('finished-video')] }, catalog, missing)), []);
});

test('local text aliases select shaped typography without imposing a pixel world', () => {
  for (const style of ['局部像素文字', '像素显隐', '文字透镜', '局部折射文字', 'local text fields', 'pixel text resolve', 'text lens']) {
    assert.deepEqual(ids(route({ style, assets: [] })), ['soft-type-reveals']);
    assert.deepEqual(ids(route({ style, assets: [], avoid_skills: ['soft-type-reveals'] })), []);
  }
  assert.deepEqual(ids(route({ style: '像素世界', assets: [asset('sprite-set')] })), ['pixel-world-cinema']);
});


test('virtual character directions preserve identity assets and production boundaries', () => {
  for (const style of ['虚拟角色', '虚拟角色表演', '角色替换', 'virtual character', 'character performance', 'Elastic Character Performance']) {
    assert.deepEqual(ids(route({ style, assets: [asset('character-reference')] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('performance-contract', 'planned')] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('performance-contract')] })), ['elastic-character-performance']);
    assert.deepEqual(ids(route({ style, assets: [asset('performance-contract')], avoid_skills: ['elastic-character-performance'] })), []);
  }
  for (const goal of ['character-action', 'character-in-scene', 'performance-transfer']) {
    assert.deepEqual(ids(route({ goals: [goal], assets: [asset('character-plan')] })), ['elastic-character-performance']);
    assert.deepEqual(ids(route({ goals: [goal], assets: [] })), []);
  }
  assert.deepEqual(ids(route({ mode: 'publish-existing', style: '虚拟角色', assets: [asset('finished-video')], publication_authorized: true })), ['github-video-embed']);
});

test('production-process passages require explicit direction and inspected stages', () => {
  for (const type of ['production-stage-set', 'reconstructed-stage-set']) {
    const assets = [asset(type)];
    for (const direction of [{ goals: ['production-process'] }, { style: 'process-to-film' }]) {
      const result = route({ ...direction, assets });
      assert.deepEqual(ids(result), ['process-to-film']);
      const candidate = result.proposals[0].candidates[0];
      assert.equal(candidate.role, 'primary');
      assert.deepEqual(candidate.evidence_assets, [type]);
      assert.deepEqual(result.requirements, []);
    }
    const explicit = route({ requested_skills: ['process-to-film'], assets });
    assert.equal(explicit.explicit_requests[0].id, 'process-to-film');
    assert.equal(explicit.explicit_requests[0].eligible, true);
    assert.deepEqual(explicit.explicit_requests[0].evidence_assets, [type]);
    assert.deepEqual(explicit.requirements, []);
  }
});

test('stage assets do not add process-to-film to an ordinary product demo', () => {
  const stages = [asset('production-stage-set'), asset('reconstructed-stage-set')];
  for (const prompt of ['Make a product demo.', '只展示最终成品，不要加入制作过程。']) {
    const unrequested = route({ prompt, assets: stages });
    assert.deepEqual(ids(unrequested), []);
    assert.deepEqual(unrequested.explicit_requests, []);
  }
  const demo = route({
    prompt: 'Make a product demo using the inspected UI.',
    goals: ['interaction'],
    assets: [asset('ui-model'), ...stages],
  });
  assert.deepEqual(ids(demo), ['cursor-led-ui-demo']);
  const requestedPassage = route({
    goals: ['interaction', 'production-process'],
    assets: [asset('ui-model'), ...stages],
  });
  assert.deepEqual(ids(requestedPassage), ['cursor-led-ui-demo', 'process-to-film']);
});

test('process-to-film reports missing stage evidence and preserves exclusions', () => {
  const insufficient = [
    [],
    [asset('production-stage-set', 'planned'), asset('reconstructed-stage-set', 'planned')],
    [asset('subject-model'), asset('process-trace'), asset('finished-video')],
  ];
  for (const assets of insufficient) {
    for (const direction of [{ goals: ['production-process'] }, { style: 'process-to-film' }]) {
      const blocked = route({ ...direction, assets });
      assert.deepEqual(ids(blocked), []);
      const candidate = blocked.blocked_goals.find(item => item.goal === 'production-process')?.candidates[0];
      assert.equal(candidate?.id, 'process-to-film');
      assert.equal(candidate.eligible, false);
      assert(candidate.reasons.some(reason => reason.includes('production-stage-set') && reason.includes('reconstructed-stage-set')));
    }
    const explicit = route({ requested_skills: ['process-to-film'], assets });
    assert.equal(explicit.explicit_requests[0].eligible, false);
    assert(explicit.explicit_requests[0].reasons.some(reason => reason.includes('production-stage-set')));
  }
  const excluded = {
    assets: [asset('production-stage-set')],
    avoid_skills: ['process-to-film'],
  };
  for (const direction of [{ goals: ['production-process'] }, { style: 'process-to-film' }]) {
    const result = route({ ...direction, ...excluded });
    assert.deepEqual(ids(result), []);
    assert(result.blocked_goals[0].candidates[0].reasons.includes('Excluded by the brief'));
  }
  const explicit = route({ requested_skills: ['process-to-film'], ...excluded });
  assert.equal(explicit.explicit_requests[0].eligible, false);
  assert(explicit.explicit_requests[0].reasons.includes('Excluded by the brief'));
});

test('editable material scenes route only from ready spatial inputs and preserve the requested stage', () => {
  const goals = ['material-editing'];
  assert.deepEqual(ids(route({ goals, assets: [] })), []);
  assert.deepEqual(ids(route({ goals, assets: [asset('source-video')] })), []);
  assert.deepEqual(ids(route({ goals, assets: [asset('editable-scene', 'planned')] })), []);
  assert.deepEqual(ids(route({ goals, assets: [asset('editable-scene')] })), ['spatial-interface-motion']);
  for (const style of ['可编辑材质', '材质联动', '自适应光影', '曲面贴字', 'editable material scenes']) {
    assert.deepEqual(ids(route({ style, assets: [asset('editable-scene')] })), ['spatial-interface-motion']);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video')] })), []);
  }
  assert.deepEqual(ids(route({ goals, assets: [asset('editable-scene')], avoid_skills: ['spatial-interface-motion'] })), []);
  assert.deepEqual(ids(route({ mode: 'publish-existing', goals, assets: [asset('finished-video')], publication_authorized: true })), ['github-video-embed']);
});

test('subtitle collage can own a text-led film while ordinary typography remains support', () => {
  const result = route({
    goals: ['subtitle-collage', 'sound-design', 'soundtrack'],
    assets: [asset('production-plan')],
  });
  assert.deepEqual(ids(result), ['soft-type-reveals', 'motion-sound-design', 'motion-soundtrack']);
  assert.equal(result.proposals[0].candidates[0].role, 'primary');
  assert.deepEqual(result.requirements, []);
  assert.deepEqual(result.blocked_goals, []);
  const supporting = route({ requested_skills: ['soft-type-reveals'], goals: ['typography'] });
  assert.equal(supporting.explicit_requests[0].role, 'support');
  assert(supporting.requirements.some(item => item.includes('primary scene')));
});

test('subtitle collage respects missing audio inputs, exclusions and stage boundaries', () => {
  const brief = { goals: ['subtitle-collage', 'soundtrack'] };
  const waiting = route(brief);
  assert.deepEqual(ids(waiting), ['soft-type-reveals']);
  assert.deepEqual(waiting.blocked_goals.map(item => item.goal), ['soundtrack']);
  const excluded = route({ ...brief, avoid_skills: ['soft-type-reveals'], assets: [asset('production-plan')] });
  assert.deepEqual(ids(excluded), ['motion-soundtrack']);
  assert(excluded.requirements.some(item => item.includes('primary scene')));
  const scoring = route({ ...brief, mode: 'score-existing', assets: [asset('finished-video')] });
  assert.deepEqual(ids(scoring), ['motion-soundtrack']);
  assert.deepEqual(scoring.blocked_goals.map(item => item.goal), ['subtitle-collage']);
  assert.deepEqual(ids(route({ ...brief, mode: 'create-skill' })), ['create-motion-skill']);
  assert.deepEqual(ids(route({ ...brief, mode: 'publish-existing', assets: [asset('finished-video')], publication_authorized: true })), ['github-video-embed']);
});

test('updating motion methods selects authoring unless an explicit mode overrides it', () => {
  for (const prompt of [
    '学习字幕拼图和哲理配乐的方法，更新motion skills',
    '改进现有视频技能',
    '参考这段片子，继续迭代motion skills',
    '迭代现有的动效技能',
    '迭代 $motion-skills',
    'Update the existing motion skill for reflective films',
    'Refine motion skills for subtitle collages',
  ]) {
    assert.equal(route({ prompt }).mode, 'create-skill');
    assert.deepEqual(ids(route({ prompt })), ['create-motion-skill']);
    assert.equal(route({ prompt, mode: 'produce', goals: ['subtitle-collage'] }).mode, 'produce');
  }
  for (const prompt of [
    '不要更新motion skills，制作一个短片', 'Do not update the motion skill; make a film',
    '别继续迭代 motion skills，做海报', '继续迭代这部短片并用 motion skills 制作',
    '用 motion skills 迭代这个视频', '迭代视频，用 motion skills',
  ]) {
    assert.equal(route({ prompt, goals: ['subtitle-collage'] }).mode, 'produce');
  }
});

test('film revisions keep Motion Skills as the tool while method revisions select the author', () => {
  const art_direction = 'Trace the change in a single locked view.';
  for (const prompt of [
    '改进这部微电影并用 motion skills 制作', '制作一个短片使用 $motion-skills',
    '更新这条宣传片，借助 motion skills 调整结尾', '优化 motion skills 制作的微电影',
    '改进这部短片 using Motion Skills', 'Improve the Motion Skills short film',
    'Revise this film with Motion Skills', '不要优化 motion skills，只调整结尾',
    'Do not improve $motion-skills. Revise the ending.',
  ]) {
    const result = route({ prompt, art_direction });
    assert.equal(result.mode, 'produce', prompt);
    assert.equal(result.art_direction, art_direction);
    assert.deepEqual(result.requirements, []);
    assert.deepEqual(result.proposals, []);
  }
  for (const prompt of [
    '迭代改进motion skills,提高技能质量', '优化 $motion-skills', '提高 motion skills 的质量',
    '制作一个可复用技能', '新增一个短片剪辑技能', 'Improve $motion-skills for short films',
    'Use this film to refine the existing motion skill', '改进 motion skills 的视频剪辑能力',
    '制作一个可复用 motion skill', '用 motion skills 做片之后，继续更新 motion skills',
  ]) {
    assert.deepEqual(ids(route({ prompt, art_direction })), ['create-motion-skill'], prompt);
    assert.equal(route({ prompt, mode: 'produce', art_direction }).mode, 'produce');
  }
  assert.deepEqual(ids(route({ prompt: '改进这部 Fable 风格微电影并用 motion skills 制作' })), ['fable-promo']);
});

test('loading feedback requires inspected state events and keeps exclusions', () => {
  const goals = ['loading-feedback'];
  assert.deepEqual(ids(route({ goals, assets: [] })), []);
  assert.deepEqual(ids(route({ goals, assets: [asset('feedback-events', 'planned')] })), []);
  assert.deepEqual(ids(route({ goals, assets: [asset('feedback-events')] })), ['reactive-icon-field']);
  assert.deepEqual(ids(route({ goals, assets: [asset('feedback-events')], avoid_skills: ['reactive-icon-field'] })), []);
  for (const style of ['加载动效', '循环加载', '状态微动效', 'loading loops', 'cyclic feedback']) {
    assert.deepEqual(ids(route({ style, assets: [asset('feedback-events')] })), ['reactive-icon-field']);
  }
});

test('learning cyclic feedback stays in method authoring without producing media', () => {
  const result = route({
    prompt: '更新 motion skills，学习循环加载动效',
    goals: ['loading-feedback'],
    assets: [asset('feedback-events')],
  });
  assert.equal(result.mode, 'create-skill');
  assert.deepEqual(ids(result), ['create-motion-skill']);
});

test('character comedy and quiet acting require a performance input and keep sound and learning distinct', () => {
  const styles = ['实景角色喜剧', '实景卡通互动', '真人与动画互动', '第一人称角色喜剧',
    'live-action character comedy', 'POV cartoon comedy', '眼神戏', '沉默特写', '情绪特写',
    '忧郁角色短片', 'quiet reaction', 'wordless close-up'];
  const actor = 'elastic-character-performance';
  for (const style of styles) {
    const brief = { style, assets: [asset('character-plan')] };
    assert.deepEqual(ids(route(brief)), [actor]);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video'), asset('character-plan', 'planned')] })), []);
    assert.deepEqual(ids(route({ ...brief, avoid_skills: [actor] })), []);
  }
  const brief = { style: styles[0], goals: ['sound-design'], assets: [asset('character-rig'), asset('production-plan')] };
  assert.deepEqual(ids(route(brief)), [actor, 'motion-sound-design']);
  assert.deepEqual(ids(route({ ...brief, prompt: '把这个拍法更新到 motion skills' })), ['create-motion-skill']);
});

test('performance goals preserve the scope of a visual choice', () => {
  const assets = [asset('character-rig')];
  const dance = { goals: ['character-dance'], assets };
  const neutral = route({ ...dance, prompt: '舞者依次入场，动作俏皮，避免卡通感' });
  assert.deepEqual(ids(neutral), ['elastic-character-performance']);
  assert.equal(neutral.style, undefined);
  assert.equal(neutral.art_direction, undefined);

  const accent = 'Keep the stage in natural light. Draw one line at touchdown and clear it as the heel settles.';
  const mixed = route({ ...dance, art_direction: accent });
  assert.equal(mixed.art_direction, accent);
  assert.equal(mixed.style, undefined);
  assert.deepEqual(mixed.requirements, []);

  for (const style of ['依次入场群舞', 'Q版群舞', 'anime dance']) {
    const result = route({ ...dance, style });
    assert.equal(result.style, style);
    assert.deepEqual(result.proposals.map(p => p.goal), ['character-dance']);
    assert.deepEqual(ids(result), ids(neutral));
  }
  const dialogue = route({ style: '虚拟角色', goals: ['character-dialogue'], assets });
  assert.deepEqual(dialogue.proposals.map(p => p.goal), ['character-dialogue']);
  assert.equal(route({ ...dance, mode: 'create-skill', style: 'Q版群舞' }).style, undefined);
});

test('cartoon ensemble directions require inspected performance inputs and respect exclusions', () => {
  const aliases = ['可爱动漫', '可爱卡通', '动漫群舞', '卡通群舞', '依次入场群舞', 'Q版群舞', 'chibi ensemble', 'cute cartoon ensemble', 'anime dance'];
  for (const style of aliases) {
    assert.deepEqual(ids(route({ style, assets: [asset('source-video'), asset('character-reference')] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('character-plan', 'planned')] })), []);
    assert.deepEqual(ids(route({ style, assets: [asset('character-plan')] })), ['elastic-character-performance']);
    assert.deepEqual(ids(route({ style, assets: [asset('character-plan')], avoid_skills: ['elastic-character-performance'] })), []);
  }
  for (const type of ['character-plan', 'character-rig', 'performance-contract']) {
    assert.deepEqual(ids(route({ goals: ['character-dance'], assets: [asset(type)] })), ['elastic-character-performance']);
  }
});

test('casting and a chorus leave the visual direction open even with a character plan', () => {
  const result = route({
    prompt: '用多音色人声和合唱做配音宣传片，音效用 Strudel',
    goals: ['voiceover', 'soundtrack'],
    assets: [asset('production-plan'), asset('character-plan')],
  });
  assert.deepEqual(ids(result), ['motion-sound-design', 'motion-soundtrack']);
});

test('ensemble choreography keeps sound, authoring and publication in their declared stages', () => {
  const brief = { goals: ['character-dance'], assets: [asset('character-plan')] };
  assert.deepEqual(ids(route(brief)), ['elastic-character-performance']);
  assert.deepEqual(ids(route({ ...brief, goals: ['character-dance', 'sound-design'] })), ['elastic-character-performance']);
  const scored = route({ ...brief, goals: ['character-dance', 'sound-design'], assets: [...brief.assets, asset('production-plan')] });
  assert.deepEqual(ids(scored), ['elastic-character-performance', 'motion-sound-design']);
  assert.deepEqual(scored.proposals.flatMap(p => p.candidates.map(c => c.role)), ['primary', 'audio']);
  assert.deepEqual(ids(route({ ...brief, mode: 'create-skill' })), ['create-motion-skill']);
  assert.deepEqual(ids(route({ ...brief, mode: 'score-existing', assets: [asset('finished-video')] })), []);
  assert.deepEqual(ids(route({ ...brief, mode: 'publish-existing', assets: [asset('finished-video')], publication_authorized: false })), []);
  assert.deepEqual(ids(route({ ...brief, mode: 'publish-existing', assets: [asset('finished-video')], publication_authorized: true })), ['github-video-embed']);
});

test('machine reveals and action montages use different evidence and preserve authoring mode', () => {
  for (const style of ['机甲启动', '机甲出场', '巨型机械', '重型机械', 'Mecha_Reveal', 'heavy machine reveal']) {
    assert.deepEqual(ids(route({ style, assets: [asset('subject-model')] })), ['mechanical-assembly-choreography']);
    assert.deepEqual(ids(route({ style, assets: [asset('curated-media-set')] })), []);
  }
  for (const style of ['动作混剪', '机甲混剪', '电影动作混剪', 'action montage', 'cinematic action montage', 'mecha montage']) {
    assert.deepEqual(ids(route({ style, assets: [asset('curated-media-set')] })), ['palette-led-montage']);
    assert.deepEqual(ids(route({ style, assets: [asset('source-video'), asset('curated-media-set', 'planned')] })), []);
  }
  const assets = [asset('subject-model'), asset('material-event'), asset('production-plan')];
  const goals = ['material-event', 'sound-design', 'soundtrack'];
  const brief = { style: '机甲出场', assets, goals };
  assert.deepEqual(ids(route(brief)), ['mechanical-assembly-choreography', 'material-event-cinema',
    'motion-sound-design', 'motion-soundtrack']);
  assert.deepEqual(ids(route({ ...brief, prompt: '更新 motion skills，学习镜头语言' })), ['create-motion-skill']);
});

test('surface mosaics route with geometry and keep backdrop and learning requests separate', () => {
  const assets = [asset('custom-geometry')];
  for (const style of ['马赛克光影', '彩片光影', '曲面半调', 'Voronoi 光影', 'Mosaic_Lighting', 'surface halftone']) {
    const result = route({ style, assets });
    assert.deepEqual(ids(result), ['abstract-field-sculpture']);
    assert.equal(result.proposals[0].goal, 'continuous-form');
    assert.deepEqual(ids(route({ style, assets: [asset('source-video'), asset('custom-geometry', 'planned')] })), []);
    assert.deepEqual(ids(route({ style, assets, avoid_skills: ['abstract-field-sculpture'] })), []);
    assert.deepEqual(ids(route({ style, assets, prompt: '更新motion skills，学会做这种视频' })), ['create-motion-skill']);
  }
  assert.deepEqual(ids(route({ style: '半调背景', assets: [...assets, asset('backdrop-model')] })), ['halftone-focus-stage']);
});

test('sound phrases and interview edits keep separate evidence and primary roles', () => {
  const mix = asset('production-plan');
  const score = { goals: ['representation-change', 'sound-design'], assets: [mix] };
  assert.deepEqual(ids(route(score)), ['motion-sound-design']);
  assert.deepEqual(ids(route({ ...score, assets: [mix, asset('representation-map')] })),
    ['representation-flow', 'motion-sound-design']);
  const interview = route({ goals: ['subtitle-collage', 'sound-design'], assets: [mix] });
  assert.deepEqual(ids(interview), ['soft-type-reveals', 'motion-sound-design']);
  assert.equal(interview.proposals[0].candidates[0].role, 'primary');
  for (const goal of ['representation-change', 'subtitle-collage']) {
    const request = { goals: [goal, 'sound-design'], assets: [asset('edited-video'), asset('representation-map')] };
    assert.deepEqual(ids(route({ ...request, mode: 'score-existing' })), ['motion-sound-design']);
    assert.deepEqual(ids(route({ ...request, prompt: '学习这两个，更新 motion skills' })), ['create-motion-skill']);
  }
});
