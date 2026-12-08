#!/usr/bin/env node
import { readFile, access } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const m=JSON.parse(await readFile(join(root,'studio/gallery/manifest.json'),'utf8'));
const args=process.argv.slice(2), errors=[];
const check=(ok,msg)=>{if(!ok)errors.push(msg);};
const expected='https://github.com/'+m.repository+'/releases/download/'+m.release+'/';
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
  for(const file of ['README.md','README.zh-CN.md']) {
    const html=await readFile(join(root,file),'utf8');
    check(!/<video\b|user-attachments\/assets|\.mp4(?:["\s<]|$)/i.test(html),file+': embedded video is forbidden.');
    const images=[...html.matchAll(/<img\s+([^>]+)>/g)];
    check(images.length===m.panels.length,file+': gallery count differs from manifest.');
    for(let i=0;i<images.length;i++) {
      const attrs=images[i][1];
      check(/\bwidth="100%"/.test(attrs),file+': every image must fill the content width.');
      check(/\balt="[^"]+"/.test(attrs),file+': image alternative text is missing.');
      check(attrs.includes('src="'+expected+m.panels[i]?.id+'.gif"'),file+': fixed Release GIF identity differs.');
    }
    const anchors=[...html.matchAll(/<a href="([^"]+)">\s*<img\s+[^>]+>\s*<\/a>/g)];
    check(anchors.length===m.panels.length,file+': each panel must have exactly one real link.');
    anchors.forEach((anchor,i)=>{
      let target=m.panels[i]?.href;
      if(file==='README.zh-CN.md' && target==='docs/guide.md') target='docs/guide.zh-CN.md';
      if(file==='README.zh-CN.md' && target?.startsWith('docs/guide.md#install')) target='docs/guide.zh-CN.md#安装主技能';
      check(anchor[1]===target,file+': navigation target differs for panel '+m.panels[i]?.id);
      check(anchor[0].includes('src="'+expected+m.panels[i]?.id+'.gif"'),file+': navigation wraps the wrong panel.');
    });
    const visible=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,'').trim();
    check(!visible,file+': visible copy belongs in the GIF or its linked guide.');
  }
}
const ai=args.indexOf('--assets');
if(ai>=0) {
  const dir=resolve(args[ai+1]||'dist/gallery');
  let total=0;
  for(const p of m.panels) {
    const file=join(dir,p.id+'.gif');
    try {
      const bytes=await readFile(file);total+=bytes.length;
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
