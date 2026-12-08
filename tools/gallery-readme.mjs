#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest=JSON.parse(await readFile(join(root,'studio/gallery/manifest.json'),'utf8'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const base='https://github.com/'+manifest.repository+'/releases/download/'+manifest.release+'/';
const args=process.argv.slice(2), pathArg=args.indexOf('--assets');
if(pathArg<0 || !args[pathArg+1]) throw new Error('Pass --assets /path/to/published-release.json from the GitHub Releases API.');
const published=JSON.parse(await readFile(resolve(args[pathArg+1]),'utf8'));
if(published.draft || published.tag_name!==manifest.release) throw new Error('A published Release matching the manifest is required.');
const assets=new Map((published.assets||[]).map(asset=>[asset.name,asset]));
for(const panel of manifest.panels) {
  const asset=assets.get(panel.id+'.gif');
  if(!asset || asset.browser_download_url!==base+panel.id+'.gif' || asset.size<20 || asset.content_type!=='image/gif' || asset.state!=='uploaded') {
    throw new Error('Missing or invalid published GIF: '+panel.id);
  }
}
for(const [name,lang] of [['README.md','en'],['README.zh-CN.md','zh']]) {
  const blocks=manifest.panels.map(panel=>{
    let href=panel.href;
    if(lang==='zh' && href==='docs/guide.md') href='docs/guide.zh-CN.md';
    if(lang==='zh' && href.startsWith('docs/guide.md#install')) href='docs/guide.zh-CN.md#安装主技能';
    return '<a href="'+escape(href)+'">\n  <img src="'+escape(assets.get(panel.id+'.gif').browser_download_url)+'" alt="'+escape(panel.alt)+'" width="100%" />\n</a>';
  });
  const body='<!-- Motion Skills: animated exhibition. Editable scenes and link map: studio/gallery/. -->\n\n<!-- github-gif-gallery:start -->\n'+blocks.join('\n\n')+'\n<!-- github-gif-gallery:end -->\n';
  await writeFile(join(root,name),body);
  console.log('Generated '+name+': '+blocks.length+' full-width GIF links.');
}
