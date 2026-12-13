import { records } from '../skills/motion-skills/scripts/collection.mjs';

export function resourceIndex() {
  const groups = { visual:'画面 · Picture', audio:'声音 · Sound', delivery:'交付 · Delivery', authoring:'编写 · Authoring' };
  const rows = records();
  const lines = ['# Motion Skills · 资源索引', '',
    '[简体中文](../README.zh-CN.md) · [English](../README.md) · [离线浏览 / Offline browser](../skills/motion-skills/references/installation.md)', '',
    '[Umbra](../skills/motion-skills/assets/umbra/) · [声画计时 / Timing](../skills/motion-skills/scripts/score-clock.mjs) · [运动检测 / Motion](../skills/motion-skills/scripts/measure-motion.mjs) · [成片检查 / Export](../skills/motion-skills/scripts/inspect-delivery.mjs)', ''];
  for (const [kind, heading] of Object.entries(groups)) {
    lines.push('## '+heading, '', '| 参考 / Reference | 素材 / Assets | 代码 / Code |','| --- | --- | --- |');
    for (const item of rows.filter(r=>r.kind===kind)) {
      const base='../skills/'+item.id+'/';
      const link=(text,path)=>'['+text+']('+base+path+')';
      const title=link(item.zh+' · '+item.name,'SKILL.md');
      const files=link('SVG',item.preview)+(item.assets.length>1?' · '+link('All','assets/'):'');
      const tools=item.scripts.length ? link(item.scripts.length===1?item.scripts[0].slice(8):String(item.scripts.length)+' files','scripts/'+(item.scripts.length===1?item.scripts[0].slice(8):'')) : '—';
      lines.push('| '+title+' | '+files+' | '+tools+' |');
    }
    lines.push('');
  }
  return lines.join('\n');
}
