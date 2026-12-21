#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSkills } from './resolve-skills.mjs';

function strings(value, field) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || !item.trim())) {
    throw new Error(`${field} must be an array of nonempty strings.`);
  }
  return [...new Set(value)];
}

function normalizeStyle(value) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/[\s_]+/g, '-');
}

// A style field records resolved user intent. Aliases belong to the catalog,
// so new style packages do not require another product-specific routing rule.
function matchStyle(brief, catalog) {
  const value = normalizeStyle(brief.style ?? '');
  if (!value) return [];
  return catalog.skills.filter(item => item.kind === 'visual' &&
    [item.id, item.name, ...(item.style_aliases ?? [])].some(alias => normalizeStyle(alias) === value));
}

// This named style is an explicit request, not a guess from a product name.
function requestsFableStyle(brief) {
  for (const field of ['style', 'prompt']) {
    if (brief[field] !== undefined && typeof brief[field] !== 'string') throw new Error(`${field} must be a string.`);
  }
  const style = (brief.style ?? '').normalize('NFKC').trim().toLowerCase();
  const aliases = /^(?:fable|fable[- ](?:style|promo)|fable(?:[- ]style)? (?:promo|launch[- ]film)|fable\s*(?:宣传片)?风格)$/i;
  if (aliases.test(style)) return true;
  const prompt = (brief.prompt ?? '').normalize('NFKC');
  if (!/(?:视频|宣传片|短片|微电影|片子|\b(?:promo|film|video)\b)/i.test(prompt)) return false;
  const negative = /(?:不要|不用|别用|别做|避免|无需|\b(?:not|no|don't|without)\b)[^，。！？,.;!?\n]{0,24}fable/i;
  if (negative.test(prompt)) return false;
  return /\bfable\b\s*(?:[-–—]\s*)?(?:style|风格|宣传片\s*风格)/i.test(prompt) ||
    /\bfable\b\s*(?:promo(?:tional)?(?:\s+(?:film|video))?|launch[- ]film)\s*(?:style|风格)/i.test(prompt);
}

// Ada lives in the director's references. It needs no extra child package.
function requestsAdaDirection(brief) {
  const alias = /^(?:ada(?:[- ](?:style|promo))?|ada[- ]style[- ]promo|ada\s*(?:宣传片\s*)?风格(?:宣传片)?)$/i;
  if (brief.style?.trim()) return alias.test(brief.style.normalize('NFKC').trim());
  const text = (brief.art_direction || brief.prompt || '').normalize('NFKC').trim();
  if (brief.art_direction && alias.test(text)) return true;
  const style = /\bada\b\s*(?:[-–—]\s*)?(?:(?:宣传片\s*)?风格|(?:promo(?:tional)?\s+)?style\b)/i;
  if (!style.test(text)) return false;
  const negated = /(?:不要|不用|别|避免|不想|无需|去掉|取消|排除|改掉|\b(?:not|no|don't|without|avoid|skip|instead of)\b)[^，。！？,.;!?\n]{0,24}\bada\b/i;
  if (negated.test(text)) return false;
  return Boolean(brief.art_direction) || /宣传片|短片|视频|片子|微电影|\b(?:promo(?:tional)?|trailer|film|video)\b/i.test(text);
}

// A named treatment can add advice, never a primary technique or an asset.
function pictureAdvice(brief, avoided) {
  const text = [brief.prompt, brief.art_direction].join('\n').normalize('NFKC');
  const omissions = [...text.matchAll(/(?:不要|不加|别用|别加|别做|不用|不需要|禁止|无需|去掉|避免|无(?=字|文字|歌词|特效|动效|代码|合成)|\b(?:no|without|avoid|omit|skip|don't|do not)\b)([^，。！？,.;!?\n]{0,42})/gi)]
    .map(match => match[1].split(/但|只要|保留|需要|\b(?:but|keep|with)\b/i)[0]).join('\n');
  // Declining decorative type must not remove requested accessibility captions.
  const artCaptions = /艺术字(?:幕)?|\bart captions?\b/i;
  const allowText = !/纯画面|\b(?:(?:text|caption|subtitle)[- ]free|wordless)\b/i.test(text) &&
    !/字幕|文字|字卡|^字|\b(?:text|words|captions?|subtitles?|typography)\b/im.test(omissions.replace(artCaptions, ''));
  const allowType = allowText && !avoided.includes('soft-type-reveals');
  const allowEffects = !/纯实拍|原片直出|\b(?:(?:live[- ]action|footage)[- ]only|(?:vfx|effects?)[- ]free)\b/i.test(text) &&
    !/特效|动效|合成|代码|\b(?:vfx|effects?|code|compositing)\b/i.test(omissions);
  const still = brief.reduced_motion || !allowEffects || /低动态|少[点用]?[特动]效|减少动态|\breduced motion\b/i.test(text);
  const art = allowType && artCaptions.test(text) && !artCaptions.test(omissions);
  const composite = allowEffects && /代码合成|代码特效|\b(?:coded compositing|programmed effects?|vfx)\b/i.test(text);
  let note = '';
  if (allowText && /无障碍字幕|\b(?:accessible|closed) captions?\b/i.test(text)) {
    note += ' Preserve accessibility captions and leave time to read each line.';
  }
  if (art) note += still
    ? ' Use still art captions with a clear reading hold.'
    : ' Design art captions around the action and hold each line still for reading.';
  if (composite) note += still
    ? ' Use subtle coded compositing without extra motion.'
    : ' Tie coded compositing to a visible event, preserving foreground edges.';
  if (art) note += ' See references/kinetic-lyrics.md#art-captions.';
  else if (composite) note += ' See references/vfx-compositing/production.md.';

  const poster = /歌词海报|\blyric[- ]posters?\b/i.test(text);
  const lyrics = allowType && !still && !/歌词|海报|\b(?:lyrics?|posters?)\b/i.test(omissions) &&
    !/纯音乐|纯器乐|无人声|\b(?:instrumental|no vocals)\b/i.test(text) &&
    (poster || /歌词动画|动态歌词|歌词字幕特效|\b(?:lyrics?[- ]video|kinetic lyrics|animated lyrics?(?: captions?)?)\b/i.test(text));
  const hybrid = !poster && /实拍|真实风|写实|\b(?:filmed|photoreal|live[- ]action|real footage)\b/i.test(text) &&
    !/纯(?:代码|动画|图形|CG|文字|排版)|只用代码|\b(?:(?:animation|code|text|typography)[- ]only|fully animated|pure animation)\b/i.test(text) &&
    !/实拍|写实|\b(?:footage|live[- ]action)\b/i.test(omissions);
  return { note, lyrics, poster, hybrid };
}

// A sourcing suggestion may help before a clip exists. Never declare an asset ready here.
function suggestsSoundLedMontage(prompt = '') {
  const text = prompt.normalize('NFKC');
  const subject = /文旅|(?:城市|国家|中国|家乡|文化|旅游)(?:形象|宣传|肖像)|非遗|手艺|真实素材|实拍素材|实拍宣传片|现场声|声画蒙太奇|声音驱动蒙太奇|\b(?:travel (?:film|video|promo)|tourism|city portrait|real footage|field recordings?|sound[- ](?:led|driven) montage)\b/i;
  const incompatible = /纯(?:动画|代码|图形|CG)|静音|无声(?:片|视频|短片)|(?:动画|手绘)限定|(?:不要|不用|别|不加|避免|无需)[^，。！？,.;!?\n]{0,12}(?:实拍|真实素材|现场声|声音|音频|音效|蒙太奇)|\b(?:silent|animation[- ]only|fully animated|pure animation|(?:no|without|avoid|skip|don't use) (?:any |real |live[- ]action )?(?:footage|recordings?|audio|sound|live[- ]action|montage))\b/i;
  return subject.test(text) && !incompatible.test(text);
}

function reportsStyleFatigue(prompt = '') {
  const text = prompt.normalize('NFKC')
    .replace(/(?:没有?|不[曾会]?|未)(?:觉得)?看腻/g, '')
    .replace(/\b(?:not|never|hardly)\s+(?:really\s+)?(?:tired|bored|sick)\b/gi, '');
  return /(?:风格|画风|套路|拍法)[^。！？!?\n]{0,12}看腻|看腻[^。！？!?\n]{0,12}(?:风格|画风|套路|拍法)/u.test(text) ||
    /\b(?:tired|bored|sick) of (?:this|that|the same|the old) (?:visual )?(?:look|style|treatment)\b/i.test(text);
}

function requestsSkillAuthoring(prompt = '') {
  // In a revision brief the package can be the tool ("用 motion skills") or
  // describe the existing cut ("Motion Skills short film"). Neither is a
  // request to edit the package. Leave independent authoring clauses intact.
  prompt = prompt.normalize('NFKC')
    .replace(/[$/]?\bmotion[\s_-]*skills?\b/gi, 'motion skills')
    .replace(/(?:(?<!复)用|借助|通过|\b(?:using|with|via)\b)\s*(?:(?:这套|这个|现有的?|the\s+)?\s*motion skills\b|(?:这个|这套)技能)/gi, ' ')
    .replace(/\bmotion skills\b\s*(?:(?:制作|生成|渲染|做)的(?:微电影|短片|宣传片|成片|视频)|(?:short\s+)?(?:film|video|promo)\b)/gi, ' ');
  const negative = /(?:不要|不需要|无需|别|\b(?:don't|do not|no need to)\b)[^，。！？,.;!?\n]{0,24}(?:创建|新增|添加|编写|制作|开发|提取|封装|更新|改进|优化|提高|提升|完善|修订|迭代|create|add|author|build|write|develop|extract|update|refine|revise|improve)[^，。！？,.;!?\n]{0,30}(?:技能|\bskills?\b)/i;
  if (negative.test(prompt)) return false;
  // Keep the object adjacent so iterating a film with Motion Skills stays in production.
  return /(?:提高|提升)\s*(?:motion skills|技能)\s*(?:的\s*)?质量/i.test(prompt) ||
    /迭代\s*(?:现有(?:的)?\s*)?(?:[$/]?(?:motion[\s_-]*)?skills?\b|(?:动效|动画|视频)?技能)/i.test(prompt) ||
    /(?:创建|新增|添加|编写|开发|提取|抽取|抽离|封装|更新|改进|优化|完善|修订|制作(?=一个|新的|新|可复用))[^，。！？,.;!?\n]{0,24}(?:技能|\bskills?\b)/i.test(prompt) ||
    /\b(?:create|add|author|build|write|develop|extract|update|refine|revise|improve)\s+(?:(?:a|an|the|new|existing|installed|reusable|custom|independent|motion|animation|video)\s+){0,6}skills?\b/i.test(prompt) ||
    /\b(?:turn|convert|extract)\b[^.!?,;\n]{0,60}\b(?:into|as)\s+(?:(?:a|an|new|reusable|motion|animation|video)\s+){0,5}skills?\b/i.test(prompt);
}

export function routeBrief(brief, catalog, availability) {
  if (!brief || typeof brief !== 'object' || Array.isArray(brief)) throw new Error('Brief must be an object.');
  if (brief.art_direction !== undefined && (typeof brief.art_direction !== 'string' || !brief.art_direction.trim())) {
    throw new Error('art_direction must be a nonempty string.');
  }
  const namedStyle = requestsFableStyle(brief);
  const requested = strings(brief.requested_skills, 'requested_skills');
  const goals = strings(brief.goals, 'goals');
  const previewOnly = (requested.includes('video-gif-preview') || goals.includes('gif-preview')) &&
    requested.every(id => id === 'video-gif-preview') && goals.every(goal => goal === 'gif-preview');
  const mode = brief.mode ?? (requested.includes('create-motion-skill') || goals.includes('create-motion-skill') || requestsSkillAuthoring(brief.prompt)
    ? 'create-skill' : previewOnly ? 'preview-existing' : 'produce');
  if (!['produce', 'list', 'publish-existing', 'preview-existing', 'create-skill', 'score-existing'].includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  const styleMatches = matchStyle(brief, catalog);
  const hasStyle = Boolean(brief.style?.trim());
  const ada = mode === 'produce' && !styleMatches.length && requestsAdaDirection(brief);
  const artDirection = mode === 'produce' ? brief.art_direction?.trim() || (ada ? 'Ada' : undefined) : undefined;
  if (mode === 'produce') {
    if (styleMatches.length === 1) {
      // Several looks can use the same acting technique. Keep a declared
      // dance or dialogue goal ahead of the technique's generic fallback.
      const supported = styleMatches[0].routing?.goals ?? [];
      const goal = goals.find(item => supported.includes(item)) ?? supported[0];
      if (goal) {
        const existing = goals.indexOf(goal);
        if (existing >= 0) goals.splice(existing, 1);
        goals.unshift(goal);
      }
      else if (!goal && !requested.includes(styleMatches[0].id)) requested.unshift(styleMatches[0].id);
    } else if (!hasStyle && !artDirection && namedStyle && !goals.includes('style-fable')) {
      goals.unshift('style-fable');
    }
  }
  const avoided = strings(brief.avoid_skills, 'avoid_skills');
  for (const key of ['reduced_motion', 'publication_authorized']) {
    if (brief[key] !== undefined && typeof brief[key] !== 'boolean') throw new Error(`${key} must be boolean.`);
  }
  const assets = brief.assets ?? [];
  if (!Array.isArray(assets)) throw new Error('assets must be an array.');
  const assetIds = new Set();
  for (const asset of assets) {
    if (!asset || typeof asset.id !== 'string' || !asset.id.trim() ||
        typeof asset.type !== 'string' || !asset.type.trim() ||
        !['available', 'planned'].includes(asset.status)) {
      throw new Error('Each asset requires a nonempty id, type, and available/planned status.');
    }
    if (assetIds.has(asset.id)) throw new Error(`Duplicate asset id: ${asset.id}`);
    assetIds.add(asset.id);
  }
  const ready = assets.filter(asset => asset.status === 'available');
  const types = new Set(ready.map(asset => asset.type));
  const installed = new Map(availability.map(item => [item.id, item]));
  const entries = catalog.skills.filter(item => item.kind !== 'orchestrator');
  function inspect(item) {
    const found = installed.get(item.id);
    const missing = (item.routing?.requires_any ?? []).filter(group => !group.some(type => types.has(type)));
    const reasons = [];
    if (!found?.installed) reasons.push(`Package ${found?.status ?? 'missing'}`);
    if (found?.reason) reasons.push(found.reason);
    if (avoided.includes(item.id)) reasons.push('Excluded by the brief');
    if (missing.length) reasons.push(...missing.map(group => `Needs one of: ${group.join(', ')}`));
    return {
      id: item.id,
      role: mode === 'produce' && item.kind === 'visual' && item.routing?.primary_goals?.some(goal => goals.includes(goal))
        ? 'primary' : item.routing?.role ?? item.kind,
      path: found?.path ?? null,
      source: found?.source ?? null, package_root: found?.package_root ?? null,
      eligible: reasons.length === 0, reasons,
      evidence_assets: ready.filter(asset => (item.routing?.requires_any ?? []).flat().includes(asset.type)).map(asset => asset.id),
    };
  }
  const candidates = entries.map(inspect);
  const result = {
    mode, proposals: [], blocked_goals: [], explicit_requests: [], requirements: [],
    reduced_motion: brief.reduced_motion === true,
    note: 'Declared readiness only. Inspect evidence and develop a direction for this subject before production.',
  };
  if (mode === 'list') return { ...result, capabilities: candidates };
  if (mode === 'create-skill') {
    result.note = 'Create or extend a reusable motion skill from the request and available references. This stage does not produce or publish a product film.';
    const author = candidates.find(item => item.id === 'create-motion-skill' && item.role === 'author');
    if (author?.eligible) result.proposals.push({ goal: 'create-motion-skill', candidates: [author] });
    else result.requirements.push(...(author?.reasons ?? ['Authoring package is missing.']));
    return result;
  }
  if (mode === 'preview-existing') {
    result.note = 'Create and verify a local GIF excerpt from inspected video. This stage neither uploads nor publishes media.';
    const preview = candidates.find(item => item.id === 'video-gif-preview');
    if (!preview?.eligible) result.requirements.push(...(preview?.reasons ?? ['GIF preview package is missing.']));
    for (const id of requested) {
      const item = candidates.find(candidate => candidate.id === id);
      result.explicit_requests.push(id === 'video-gif-preview' && item ? item
        : { id, eligible: false, reasons: ['Only video-gif-preview belongs to preview-existing mode.'] });
    }
    if (!result.requirements.length) result.proposals.push({ goal: 'gif-preview', candidates: [preview] });
    return result;
  }
  if (mode === 'publish-existing') {
    if (brief.publication_authorized !== true) result.requirements.push('Explicit publication authorization is required.');
    if (!types.has('finished-gif') && !types.has('finished-video')) result.requirements.push('An inspected finished-gif or finished-video source is required.');
    const delivery = candidates.find(item => item.id === 'github-video-embed');
    if (!delivery?.eligible) result.requirements.push(...(delivery?.reasons ?? ['Delivery package is missing.']));
    if (!result.requirements.length) result.proposals.push({ goal: 'delivery', candidates: [delivery] });
    return result;
  }
  if (mode === 'score-existing') {
    result.note = 'Score the inspected existing picture. Select audio methods and preserve its visual edit; this stage does not publish media.';
    if (!['edited-video', 'finished-video', 'animatic'].some(type => types.has(type))) {
      result.requirements.push('An inspected edited-video, finished-video or animatic is required.');
    }
    for (const id of requested) {
      const item = candidates.find(candidate => candidate.id === id);
      const kind = entries.find(entry => entry.id === id)?.kind;
      result.explicit_requests.push(!item
        ? { id, eligible: false, reasons: ['Unknown child skill'] }
        : kind === 'audio' ? item
        : { ...item, eligible: false, reasons: ['Only audio skills belong to score-existing mode.'] });
    }
    for (const goal of goals.length ? goals : ['sound-design']) {
      const matching = entries.filter(item => item.kind === 'audio' && item.routing?.goals?.includes(goal)).map(inspect);
      const eligible = matching.filter(item => item.eligible);
      if (eligible.length) result.proposals.push({ goal, candidates: eligible });
      else result.blocked_goals.push({ goal, candidates: matching, reason: matching.length ? 'No ready candidate' : 'No registered audio technique for this goal' });
    }
    return result;
  }
  result.note += ' First, say in one conversational sentence what changes in the viewer’s understanding or feelings and which detail causes it. Rework any cut that loses the thought or the emotional thread. Make spoken lines clear on first hearing. Drop effects that add nothing. See references/expression-review.md#emotion.';
  const finish = pictureAdvice(brief, avoided);
  result.note += finish.note;
  if (ada) {
    result.note += ' Read references/ada-promo.md. Follow one editable point into a material change and score its consequence.';
    if (brief.reduced_motion) result.note += ' Use a locked camera and a local change.';
  }
  if (hasStyle && !ada && styleMatches.length !== 1) {
    result.requirements.push(styleMatches.length
      ? `Ambiguous explicit style: ${brief.style}. Use a unique skill id.`
      : `Unknown explicit style: ${brief.style}. Resolve it to a registered style or an original art direction.`);
  }
  // A technique ID alone loses the distinction between different style aliases.
  if (styleMatches.length === 1) result.style = brief.style.trim();
  if (artDirection) result.art_direction = artDirection;
  const openLook = !hasStyle && !artDirection && !namedStyle;
  const tired = reportsStyleFatigue(brief.prompt);
  if (openLook) {
    result.note += ' Where the look is open, choose the action and setting that make that change clear. Keep any anime or cartoon accent brief and optional. Avoid the recurring gold silhouettes and halo stage. Skip electric tech-blue cityscapes unless explicitly requested. For a remake, change the setting, action and camera path.';
  }
  if (tired) {
    result.note += ' Preserve explicit requests. Rebuild the action, viewpoint and ending before adding effects. Compare moving passages without titles or sound using references/taste-curation.md#style-fatigue.';
  }
  for (const id of requested) {
    const item = candidates.find(candidate => candidate.id === id);
    if (!item) result.explicit_requests.push({ id, eligible: false, reasons: ['Unknown child skill'] });
    else if (['delivery', 'authoring'].includes(entries.find(entry => entry.id === id)?.kind)) {
      result.explicit_requests.push({ ...item, eligible: false, reasons: [item.role === 'author'
        ? 'Use create-skill mode to author a reusable skill.' : id === 'video-gif-preview'
          ? 'Use preview-existing mode with inspected video to create a local GIF.'
          : 'Run the delivery stage after production and authorization.'] });
    } else result.explicit_requests.push(item);
  }
  for (const goal of goals) {
    const matching = entries.filter(item => ['visual', 'audio'].includes(item.kind) && item.routing?.goals?.includes(goal)).map(inspect);
    const eligible = matching.filter(item => item.eligible);
    if (eligible.length) result.proposals.push({ goal, candidates: eligible });
    else result.blocked_goals.push({ goal, candidates: matching, reason: matching.length ? 'No ready candidate' : 'No registered technique for this goal' });
  }
  if (!goals.length && !requested.length && !artDirection) result.requirements.push('Derive editorial goals from the product brief.');
  const hasPrimary = [...result.proposals.flatMap(item => item.candidates), ...result.explicit_requests]
    .some(item => item.eligible && item.role === 'primary');
  const footage = installed.get('adaptive-video-art');
  const wantsMontage = styleMatches[0]?.id === 'adaptive-video-art' &&
    /声画蒙太奇|实拍文旅|声音驱动蒙太奇|sound-(?:led|driven)-montage/.test(normalizeStyle(brief.style));
  const footageBrief = openLook && !tired && suggestsSoundLedMontage(brief.prompt) &&
    (!hasPrimary || goals.includes('video-art') || requested.includes('adaptive-video-art'));
  const localOnly = /(?:不要|禁止|不许|别|不)(?:联网|上网|外搜)|(?:仅|只)(?:使用|用)(?:我的?|本地|现有|自带|提供)|\b(?:offline|local[- ]only|no (?:internet|web|online)|only (?:local|my|provided))\b/i.test(brief.prompt ?? '');
  if ((wantsMontage || footageBrief) && footage?.installed && !avoided.includes('adaptive-video-art')) {
    result.note += ' Try sound-led montage first.';
    result.note += localOnly
      ? ' Use permitted local recordings only. Stay offline.'
      : ' Find real footage and field recordings within the brief’s source limits. See references/installation.md#source-real-material.';
    result.note += ' Check provenance and rights. Match an action across a change of scale. See resources/techniques/adaptive-video-art/references/sound-led-montage.md.';
  } else if (localOnly) {
    result.note += ' Use only permitted local material. Stay offline.';
  }
  const lyricTrial = finish.lyrics && openLook && !tired &&
    candidates.some(item => item.id === 'soft-type-reveals' && item.eligible);
  const hybrid = lyricTrial && finish.hybrid && (!hasPrimary || goals.includes('video-art') || requested.includes('adaptive-video-art')) &&
    footage?.installed && !avoided.includes('adaptive-video-art');
  if (hybrid) {
    result.note += ' Anchor animated lyric captions to the filmed or photoreal action. Accent one cleared word on the sung syllable and keep the line readable. See references/kinetic-lyrics.md#hybrid-vocal-mv.';
  } else if (lyricTrial && !hasPrimary && !footageBrief) {
    result.note += finish.poster
      ? ' For the lyric-poster, let a word carry the action and change its payoff on the refrain. See references/kinetic-lyrics.md#lyric-posters.'
      : ' Time cleared lyrics to the sung phrase and keep the line readable. See references/kinetic-lyrics.md#plan-a-phrase.';
  }
  if (wantsMontage || footageBrief || hybrid || goals.includes('video-art') ||
      requested.includes('adaptive-video-art') || assets.some(a => ['source-video', 'material-footage', 'tracked-footage'].includes(a.type)) ||
      /实拍|真实画面|纪实|live[- ]action|real footage/i.test(brief.prompt ?? '')) {
    result.note += ' For real images, reject stock clichés and prior use. Prefer recent captures from the audience’s language region. Reserve archives for irreplaceable events. See references/installation.md#screen-footage.';
  }
  if (!hasPrimary && !artDirection) result.requirements.push('Choose a product-specific primary scene; no generic hero fallback is selected.');
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node route-skills.mjs /absolute/brief.json');
    const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const catalog = JSON.parse(readFileSync(join(here, 'references/catalog.json'), 'utf8'));
    const brief = JSON.parse(readFileSync(resolve(process.argv[2]), 'utf8'));
    console.log(JSON.stringify(routeBrief(brief, catalog, resolveSkills(catalog, dirname(here), { resourcesRoot: join(here, 'resources') })), null, 2));
  } catch (error) {
    console.error(`Routing failed: ${error.message}`);
    process.exitCode = 1;
  }
}
