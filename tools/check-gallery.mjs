#!/usr/bin/env node
import { readFile, access } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { checkCompactReadme } from './compact-gallery-layout.mjs';
import { assertGalleryEligible } from './gallery-disposition.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const m=JSON.parse(await readFile(join(root,'studio/gallery/manifest.json'),'utf8'));
const args=process.argv.slice(2), errors=[];
const check=(ok,msg)=>{if(!ok)errors.push(msg);};
try { assertGalleryEligible({release:m.release}); } catch(error) { errors.push(error.message); }
const expected='https://github.com/'+m.repository+'/releases/download/'+m.release+'/';
const heroBudget=20*1024*1024;
const localize=(href,file)=> {
  if(file==='README.zh-CN.md' && href==='docs/guide.md') return 'docs/guide.zh-CN.md';
  if(file==='README.zh-CN.md' && href?.startsWith('docs/guide.md#install')) return 'docs/guide.zh-CN.md#安装主技能';
  if(file==='README.zh-CN.md' && (href==='docs/showreel.md' || href?.startsWith('docs/showreel.md#'))) return href.replace('docs/showreel.md','docs/showreel.zh-CN.md');
  if(file==='README.zh-CN.md' && (href==='docs/math-film.md' || href?.startsWith('docs/math-film.md#'))) return href.replace('docs/math-film.md','docs/math-film.zh-CN.md');
  if(file==='README.zh-CN.md' && (href==='docs/language-film.md' || href?.startsWith('docs/language-film.md#'))) return href.replace('docs/language-film.md','docs/language-film.zh-CN.md');
  if(file==='README.zh-CN.md' && (href==='docs/motion-studies.md' || href?.startsWith('docs/motion-studies.md#'))) return href.replace('docs/motion-studies.md','docs/motion-studies.zh-CN.md');
  if(file==='README.zh-CN.md' && (href==='docs/three-film.md' || href?.startsWith('docs/three-film.md#'))) return href.replace('docs/three-film.md','docs/three-film.zh-CN.md');
  return href;
};
let hero=null;
const films=[];
const featured=m.featured??[];
check(Array.isArray(featured),'featured must be an array.');
const filmConfigs=[...(m.hero!==undefined?[m.hero]:[]),...(Array.isArray(featured)?featured:[])];
for(const [index,h] of filmConfigs.entries()) {
  const format=h && typeof h==='object' && !Array.isArray(h)
    && typeof h.release==='string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(h.release)
    && h.release.toLowerCase()!=='latest' && !h.release.startsWith('untagged-')
    && typeof h.asset==='string' && /^[A-Za-z0-9][A-Za-z0-9._-]*\.gif$/.test(h.asset)
    && typeof h.alt==='string' && h.alt.trim().length>30 && !/[\x00-\x1f\x7f]/.test(h.alt);
  check(format,'Hero requires an explicit fixed Release, safe GIF filename and meaningful single-line alt text.');
  const link=typeof h?.href==='string' && Boolean(h.href)
    && !/[\s\x00-\x1f\x7f\\?:%]/.test(h.href) && !h.href.startsWith('/')
    && !h.href.split('#')[0].split('/').some(p=>!p || p==='.' || p==='..');
  check(link,'Hero destination must be a repository-relative path without traversal, encoding or query parameters.');
  if(link) {
    for(const file of ['README.md','README.zh-CN.md']) {
      const target=resolve(root,localize(h.href,file).split('#')[0]);
      check(target.startsWith(root+sep),'Hero destination escapes the repository.');
      try {await access(target);} catch {errors.push('Missing hero target: '+localize(h.href,file));}
    }
  }
  if(format && link) {
    const entry={...h,id:m.hero!==undefined&&index===0?'showreel-hero':'featured-'+index,source:'https://github.com/'+m.repository+'/releases/download/'+h.release+'/'+h.asset};
    check(!films.some(f=>f.source===entry.source),'Duplicate featured film: '+entry.source);
    films.push(entry);
    if(entry.id==='showreel-hero') hero=entry;
  }
}
const seen=new Set();
for(const p of m.panels) {
  check(/^[a-z][a-z0-9-]*$/.test(p.id)&&!seen.has(p.id),'Invalid or duplicate panel ID: '+p.id);seen.add(p.id);
  check(p.alt.length>30,p.id+': meaningful alternative text is required.');
  check(!/^\w+:|^\/\//.test(p.href),p.id+': use an auditable repository link.');
  const target=resolve(root,p.href.split('#')[0]);
  check(target.startsWith(root+sep),p.id+': link escapes repository.');
  try {await access(target);} catch {errors.push(p.id+': missing target '+p.href);}
  try {
    const module=await import(join(root,'studio/gallery',p.module));
    check(typeof module[p.export]==='function',p.id+': missing scene export.');
  } catch(e) {errors.push(p.id+': '+e.message);}
}
if(args.includes('--readme')) {
  const entries=[...films,...m.panels.map(p=>({...p,source:expected+p.id+'.gif'}))];
  for(const file of ['README.md','README.zh-CN.md']) {
    const html=await readFile(join(root,file),'utf8');
    check(!/<video\b|user-attachments\/assets|\.mp4(?:["\s<]|$)/i.test(html),file+': embedded video is forbidden.');
    if(m.compact){
      try{await checkCompactReadme(root,m,file,html,films);}catch(e){errors.push(e.message);}
      check(html.startsWith('```bash\nnpx skills add LIghtJUNction/motion-skills --skill motion-skills --global\n```\n\n'),file+': the director install command must lead the gallery.');
      continue;
    }
    const images=[...html.matchAll(/<img\s+([^>]+)>/g)];
    check(images.length===entries.length,file+': gallery count differs from manifest.');
    for(let i=0;i<images.length;i++) {
      const attrs=images[i][1];
      check(/\bwidth="100%"/.test(attrs),file+': every image must fill the content width.');
      check(/\balt="[^"]+"/.test(attrs),file+': image alternative text is missing.');
      check(attrs.includes('src="'+entries[i]?.source+'"'),file+': fixed Release GIF identity differs.');
    }
    const anchors=[...html.matchAll(/<a href="([^"]+)">\s*<img\s+[^>]+>\s*<\/a>/g)];
    check(anchors.length===entries.length,file+': each panel must have exactly one real link.');
    anchors.forEach((anchor,i)=>{
      const target=localize(entries[i]?.href,file);
      check(anchor[1]===target,file+': navigation target differs for panel '+entries[i]?.id);
      check(anchor[0].includes('src="'+entries[i]?.source+'"'),file+': navigation wraps the wrong panel.');
    });
    const installation='```bash\nnpx skills add LIghtJUNction/motion-skills --skill motion-skills --global\n```\n\n';
    check(html.startsWith(installation),file+': the director install command must lead the gallery.');
    const visible=html.replace(installation,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,'').trim();
    check(!visible,file+': visible copy belongs in the GIF or its linked guide.');
  }
}
const hi=args.indexOf('--hero-assets');
if(hi>=0) {
  if(!hero) errors.push('--hero-assets requires a valid manifest.hero.');
  else {
    try {
      const file=join(resolve(args[hi+1]||'dist/showreel'),hero.asset);
      const inspected=JSON.parse(execFileSync('python3',[join(root,'skills/github-video-embed/scripts/video-embed.py'),'inspect',file,'--max-bytes',String(heroBudget)],{encoding:'utf8'}));
      check(inspected.frames>1&&inspected.infinite_loop,'Hero must be a looping animation.');
      execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'],{stdio:['ignore','ignore','pipe']});
      console.log('Showreel hero: '+inspected.frames+' decoded frames, '+(inspected.size/1048576).toFixed(2)+' MiB');
    } catch(e) {errors.push('Showreel hero: '+e.message);}
  }
}
const ci=args.indexOf('--compact-assets');
if(ci>=0){
  try{
    const c=m.compact,dir=resolve(args[ci+1]||'dist/gallery-compact'),file=join(dir,c.asset);
    const bytes=await readFile(file);
    const report=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
    assertGalleryEligible({release:c.release,assets:[{name:c.asset,sha256:createHash('sha256').update(bytes).digest('hex')}]});
    check(report.release===c.release&&report.assets.length===1&&report.assets[0].size===bytes.length&&report.assets[0].sha256===createHash('sha256').update(bytes).digest('hex'),'Compact gallery receipt mismatch.');
    const inspected=JSON.parse(execFileSync('python3',[join(root,'skills/github-video-embed/scripts/video-embed.py'),'inspect',file,'--max-bytes',String(c.max_bytes)],{encoding:'utf8'}));
    check(inspected.width===c.width&&inspected.height===c.height,'Compact gallery dimensions differ.');
    check(inspected.frames>1&&inspected.infinite_loop,'Compact gallery must be a looping animation.');
    check(Math.abs(inspected.duration_seconds-c.duration)<0.15,'Compact gallery duration differs.');
    execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'],{stdio:['ignore','ignore','pipe']});
    console.log('Compact gallery: '+inspected.frames+' decoded frames, '+bytes.length+' bytes.');
  }catch(e){errors.push('Compact gallery: '+e.message);}
}
const ai=args.indexOf('--assets');
if(ai>=0) {
  const dir=resolve(args[ai+1]||'dist/gallery');
  let total=0;
  for(const p of m.panels) {
    const file=join(dir,p.id+'.gif');
    try {
      const bytes=await readFile(file);total+=bytes.length;
      assertGalleryEligible({release:m.release,assets:[{name:p.id+'.gif',sha256:createHash('sha256').update(bytes).digest('hex')}]});
      const inspected=JSON.parse(execFileSync('python3',[join(root,'skills/github-video-embed/scripts/video-embed.py'),'inspect',file,'--max-bytes',String(m.max_asset_bytes)],{encoding:'utf8'}));
      check(inspected.width===m.width&&inspected.height===m.height,p.id+': incorrect dimensions.');
      check(inspected.frames>1&&inspected.infinite_loop,p.id+': must be a looping animation.');
      check(Math.abs(inspected.duration_seconds-m.duration)<0.11,p.id+': duration differs.');
      execFileSync('ffmpeg',['-v','error','-i',file,'-f','null','-'],{stdio:['ignore','ignore','pipe']});
      console.log(p.id+': '+inspected.frames+' decoded frames, '+(bytes.length/1048576).toFixed(2)+' MiB');
    } catch(e) { errors.push(p.id+': '+e.message); }
  }
  check(total<=m.max_total_bytes,'Total gallery exceeds its byte budget.');
  console.log('Gallery: '+(total/1048576).toFixed(2)+' MiB');
}
if(errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
else console.log('Gallery links, scene exports'+(ai>=0?', decoded GIFs and budgets':'')+(args.includes('--readme')?', full-width READMEs':'')+' verified.');
