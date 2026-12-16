// Regenerate from pinned metadata and local editorial notes. No network access.
import { readFileSync, writeFileSync } from 'node:fs';
import { skills, routes, focus } from '../skills/motion-skills/scripts/astra.mjs';
import { sourceUrl } from '../skills/motion-skills/scripts/astra-files.mjs';

const target = new URL('../docs/astra-video-skills.md', import.meta.url);
const labels = {doc63: '正文 6.3', repo63: '仓库 6.3', astra: 'Astra', general: '通用'};
const order = Object.keys(labels);
const local = '../skills/motion-skills/references/';
const byId = new Map(skills.map(s => [s.id, s]));
const link = (s, path=s.path) => sourceUrl(s,path).replaceAll('(', '%28').replaceAll(')', '%29');
const entry = s => '[' + s.id + '](' + link(s) + ')';
const count = key => skills.filter(s=>s.signal===key).length;
const text = [
  '# Astra 视频制作技能目录', '',
  '[使用方法](' + local + 'astra-video.md) · [Cinematic City Blender](' + local + 'astra-city.md) · [可执行分镜](' + local + 'astra-production.md) · [观众审片](' + local + 'audience-review.md)', '',
  '共 ' + skills.length + ' 份技能说明，来自 ' + new Set(skills.map(s=>s.repo)).size + ' 个公开仓库。点击 ID 查看特定提交的原文。按环节展开末尾的完整清单。', '',
  '技能正文提到 6.3 的有 ' + count('doc63') + ' 份，仅仓库说明提到的有 ' + count('repo63') + ' 份，其他 Astra 相关的有 ' + count('astra') + ' 份，通用的有 ' + count('general') + ' 份。名称出现的位置不能证明兼容性。许可列只作检索线索。', '',
  '`npm run motion -- astra route "用 Blender 拍一段城市航拍，配原声"` 可查本地操作和复核要点。`npm run motion -- astra show mov2rig` 可查单项来源、版本与摘要。', '',
  '## 按制作环节选用', '',
  '| 环节 | 数量 | 建议从这里试 |', '| --- | ---: | --- |',
  ...routes.map(r=>'| [' + r.name + '](' + local + r.local + ') | ' + skills.filter(s=>s.stage===r.id).length + ' | ' + r.start.slice(0,2).map(id=>entry(byId.get(id))).join(' · ') + ' |'),
  '', '## 正文提到 6.3 的技能', '',
  '| ID | 环节 | 在制作中怎么试 |', '| --- | --- | --- |',
];
for (const r of routes) for (const s of skills.filter(s=>s.stage===r.id && s.signal==='doc63')) {
  if (!focus[s.id]) throw Error('Missing usage note for '+s.id);
  text.push('| '+entry(s)+' | '+r.name+' | '+focus[s.id]+' |');
}
text.push('', '## 逐项来源', '', '每份说明仅在主要环节计一次。点击「仓库 6.3」可核查该提交的 README。', '');
for (const r of routes) {
  const rows = skills.filter(s=>s.stage===r.id).sort((a,b)=>order.indexOf(a.signal)-order.indexOf(b.signal) ||
    (a.id < b.id ? -1 : 1));
  text.push('<details>', '<summary>'+r.name+' · '+rows.length+'</summary>', '', r.do, '', r.check, '',
    '| ID | 仓库 | 提及位置 | 许可线索 |', '| --- | --- | --- | --- |');
  for (const s of rows) {
    const evidence = s.signal==='repo63' ? '['+labels.repo63+']('+link(s,s.mention)+')' : labels[s.signal];
    text.push('| '+entry(s)+' | '+s.repo+' | '+evidence+' | '+s.license+' |');
  }
  text.push('', '</details>', '');
}
const body = text.join('\n');
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== body) throw Error('Run npm run catalog:sync to update the Astra catalog.');
} else writeFileSync(target, body);
