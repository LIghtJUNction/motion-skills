// Compare public signals across unseen authors. No ballots or media are read here.
import { createHash } from 'node:crypto';

// Optional caption-only labels for discovery. Do not infer what the clip actually shows.
export function captionCue(text) {
  const value = text.normalize('NFKC').toLowerCase();
  if (/跟练|干货|保姆级|教程|技巧|教学|教你|手把手|做法|步骤|怎么做|零基础|攻略|一学就会|新手|学会|公式|食谱|图解|知识点|指法|琴谱|曲谱|一键|怎么拍|如何做|讲题|练习|招式|菜谱|入门|懒人版|教会/u.test(value)) return '实操';
  if (/[?？]|为什么|为何|是什么|怎么|如何|到底|多少|你知道|原来|居然|竟然|揭秘|真相|科普|实测/u.test(value)) return '问答';
  if (/现场|演唱|演出|舞台|神曲|乐器|演奏|翻唱|翻跳|音乐会|舞蹈|伴奏|合唱|完整版|名场面|高光|独奏|独唱|现场版|翻弹|弹唱|合奏|舞团|solo|live/u.test(value)) return '表演';
  if (/氛围感|治愈|放松|沉浸|解压|孤独|遗憾|青春|浪漫|回忆|成长|夜晚|情绪|下雨|黄昏|日出|日落|思念|下雪|校园|日常|生活记录|vlog|asmr/u.test(value)) return '情境';
  return '其他';
}

const measures = {
  likes: r => r.likes,
  savesPer100Likes: r => 100 * r.saves / r.likes,
  sharesPer100Likes: r => 100 * r.shares / r.likes
};
const practiceGroup = r => ({...r, feature:r.feature === '实操' ? '实操' : '其余'});
const round = x => Number(x.toFixed(5));
const mean = xs => xs.reduce((a,b) => a + b, 0) / xs.length;
function median(xs) {
  const a = [...xs].sort((a,b) => a-b);
  return (a[Math.floor((a.length-1)/2)] + a[Math.floor(a.length/2)]) / 2;
}
function group(rows, field) {
  const out = new Map();
  for (const r of rows) {
    if (!out.has(r[field])) out.set(r[field], []);
    out.get(r[field]).push(r);
  }
  return out;
}
function authorMedian(rows, get) {
  return median([...group(rows,'author').values()].map(part => median(part.map(get))));
}
function centers(rows, field, get, base) {
  const output = new Map();
  for (const [name,part] of group(rows, field)) {
    const n = group(part,'author').size;
    // Shrink small cells toward the training median. No estimate below five authors.
    if (n < 5) continue;
    const value = (n * authorMedian(part,get) + 8 * base) / (n + 8);
    output.set(name, {name, authors:n, value});
  }
  return output;
}
function model(rows, get) {
  const pooled = authorMedian(rows,get);
  const genres = centers(rows,'genre',get,pooled);
  const byGenre = row => genres.get(row.genre)?.value ?? pooled;
  const features = centers(rows,'feature',r => get(r) - byGenre(r),0);
  return {
    genres, features,
    predict(row) {
      const genre = byGenre(row);
      const feature = Math.max(0,genre + (features.get(row.feature)?.value ?? 0));
      return {pooled,genre,feature};
    }
  };
}
// Use signed out-of-fold residuals for direction, absolute ones for size.
function genreDiagnostics(held, keys) {
  const result = [];
  for (const [name,rows] of group(held,'genre')) {
    const authors = [...group(rows,'author').values()];
    if (authors.length < 5) continue;
    const direction = authors.map(part => round(mean(part.map(r => r.delta.feature))));
    const logMAE = Object.fromEntries(keys.map(k => [k,
      round(mean(authors.map(part => mean(part.map(r => Math.abs(r.delta[k]))))))
    ]));
    result.push({name,authors:authors.length,
      over:direction.filter(x => x > 0).length,
      under:direction.filter(x => x < 0).length,
      tied:direction.filter(x => x === 0).length,
      logMAE});
  }
  return result.sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}
function evaluate(rows, measure) {
  const get = r => Math.log1p(measure(r));
  const labels = new Set(rows.map(r => r.feature));
  const checkPractice = labels.has('实操') && labels.size > 2;
  const keys = ['pooled', 'genre', 'feature'];
  if (checkPractice) keys.push('binary');
  const folds = [], held = [];
  for (let i=0; i<5; i++) {
    const train = rows.filter(r => r.fold !== i);
    const hold = group(rows.filter(r => r.fold === i),'author');
    if (!hold.size || !train.length) continue;
    const fitted = model(train,get);
    // Collapse labels without changing the training authors or the held-out works.
    const binary = checkPractice ? model(train.map(practiceGroup),get) : null;
    const errors = [...hold.values()].map(part => {
      const residuals = part.map(r => {
        const predicted = fitted.predict(r);
        if (binary) predicted.binary = binary.predict(practiceGroup(r)).feature;
        const observed = get(r);
        const delta = Object.fromEntries(keys.map(k => [k,predicted[k] - observed]));
        held.push({author:r.author, genre:r.genre, delta});
        return keys.map(k => Math.abs(delta[k]));
      });
      return keys.map((_,j) => mean(residuals.map(x => x[j])));
    });
    folds.push({authors:hold.size, errors});
  }
  const averages = parts => Object.fromEntries(keys.map((k,i) => [k,mean(parts.map(p => p[i]))]));
  const all = averages(folds.flatMap(f => f.errors));
  const compare = (candidate, reference) => {
    const wins = folds.filter(f => {
      const a = averages(f.errors);
      return a[candidate] < a[reference];
    }).length;
    const reduction = all[reference] > 0 ? 1-all[candidate]/all[reference] : 0;
    return {reduction:round(reduction), wins, suggest:folds.length === 5 && wins >= 4 && reduction >= 0.02};
  };
  const genre = compare('genre','pooled');
  const incremental = compare('feature','genre');
  const combined = compare('feature','pooled');
  const useFeatures = incremental.suggest && combined.suggest;
  const fit = model(rows,get);
  // Report only aggregate cells. These descriptions never enter the held-out predictions.
  const describe = (table, fn) => [...table.values()].map(({name,authors,value}) =>
    ({name,authors,estimate:round(fn(value))})).sort((a,b)=>b.estimate-a.estimate);
  return {
    logMAE: Object.fromEntries(keys.map(k=>[k,round(all[k])])),
    byGenre:genreDiagnostics(held,keys),
    genreVsPooled:genre, featureVsGenre:incremental, combinedVsPooled:combined,
    ...(checkPractice ? {practiceCheck:{
      binaryVsGenre:compare('binary','genre'),
      binaryVsPooled:compare('binary','pooled'),
      detailVsBinary:compare('feature','binary')
    }} : {}),
    nextCheck:useFeatures ? 'genre+feature' : genre.suggest ? 'genre' : 'none',
    genreCenters:genre.suggest || useFeatures ? describe(fit.genres,Math.expm1) : [],
    onePlusFactors:useFeatures ? describe(fit.features,Math.exp) : []
  };
}

function withinGenre(rows) {
  // Descriptive cross-check only: compare each author's median with and without a cue.
  const counts = new Map();
  for (const part of group(rows,'author').values()) {
    for (const cell of group(part,'genre').values()) {
      for (const [name,examples] of group(cell,'feature')) {
        const rest = cell.filter(r => r.feature !== name);
        if (!rest.length) continue;
        const ratio = r => r.saves / r.likes;
        const delta = median(examples.map(ratio)) - median(rest.map(ratio));
        if (!counts.has(name)) counts.set(name,{name,higher:0,lower:0,tied:0});
        counts.get(name)[delta > 0 ? 'higher' : delta < 0 ? 'lower' : 'tied']++;
      }
    }
  }
  return [...counts.values()].filter(r => r.higher+r.lower+r.tied >= 5)
    .sort((a,b)=>a.name.localeCompare(b.name));
}

function label(s) {
  return typeof s === 'string' && s.trim() === s && s.length > 0;
}

export function study(input, minLikes = 1000) {
  if (!Array.isArray(input) || !input.length || !Number.isSafeInteger(minLikes) || minLikes < 1)
    throw new Error('Expected public rows and a positive integer minimum for likes');
  const seen = new Set(), rows = [];
  const usingCaptions = input[0]?.caption !== undefined;
  let missingAuthor = 0, belowFloor = 0;
  for (const raw of input) {
    if (usingCaptions !== (raw?.caption !== undefined) ||
        (usingCaptions && (raw.feature !== undefined || !label(raw.caption))))
      throw new Error('Use a caption or a single preassigned feature, not both');
    const r = raw?.caption === undefined ? raw : {...raw,feature:captionCue(raw.caption)};
    if (!label(r?.id) || !label(r.genre) || !label(r.feature) ||
        (r.author !== null && !label(r.author)) || 'pick' in r || 'viewer' in r ||
        (r.source !== undefined && r.source !== 'public') ||
        ![r.likes,r.saves,r.shares].every(n => Number.isSafeInteger(n) && n >= 0))
      throw new Error('Expected public counts, genre, feature and an author key or null');
    if (seen.has(r.id)) throw new Error('Duplicate work. Select one snapshot before fitting.');
    seen.add(r.id);
    if (r.author === null) { missingAuthor++; continue; }
    if (r.likes < minLikes) { belowFloor++; continue; }
    const fold = createHash('sha256').update(r.author).digest().readUInt32BE(0) % 5;
    rows.push({...r,fold});
  }
  const authors = group(rows,'author').size;
  const foldAuthors = Array.from({length:5},(_,i) => group(rows.filter(r=>r.fold===i),'author').size);
  const summary = {scope:'public-counts', minLikes, received:input.length, missingAuthor,
    belowFloor, eligible:rows.length, authors, genres:group(rows,'genre').size, foldAuthors};
  if (authors < 30 || Math.min(...foldAuthors) < 3) return {...summary,status:'insufficient'};
  return {...summary,status:'evaluated', sameAuthorGenreSaves:withinGenre(rows), metrics:Object.fromEntries(
    Object.entries(measures).map(([key,measure])=>[key,evaluate(rows,measure)]))};
}
