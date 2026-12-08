#!/usr/bin/env node
import { access, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest=JSON.parse(await readFile(join(root,'studio/gallery/manifest.json'),'utf8'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const base='https://github.com/'+manifest.repository+'/releases/download/'+manifest.release+'/';
const args=process.argv.slice(2), pathArg=args.indexOf('--assets');
const localize=(href,lang)=> {
  if(lang==='zh' && href==='docs/guide.md') return 'docs/guide.zh-CN.md';
  if(lang==='zh' && href.startsWith('docs/guide.md#install')) return 'docs/guide.zh-CN.md#安装主技能';
  if(lang==='zh' && (href==='docs/showreel.md' || href.startsWith('docs/showreel.md#'))) return href.replace('docs/showreel.md','docs/showreel.zh-CN.md');
  return href;
};
async function heroAsset() {
  if(manifest.hero===undefined) return null;
  const h=manifest.hero;
  if(!h || typeof h!=='object' || Array.isArray(h)
    || typeof h.release!=='string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(h.release)
    || h.release.toLowerCase()==='latest' || h.release.startsWith('untagged-')
    || typeof h.asset!=='string' || !/^[a-z0-9][a-z0-9._-]*\.gif$/.test(h.asset)
    || typeof h.alt!=='string' || h.alt.trim().length<=30 || /[\x00-\x1f\x7f]/.test(h.alt)) {
    throw new Error('The hero requires an explicit fixed Release, safe GIF filename and meaningful single-line alt text.');
  }
  if(typeof h.href!=='string' || !h.href || /[\s\x00-\x1f\x7f\\?:%]/.test(h.href)
    || h.href.startsWith('/') || h.href.split('#')[0].split('/').some(p=>!p || p==='.' || p==='..')) {
    throw new Error('The hero destination must be a repository-relative path without traversal, encoding or query parameters.');
  }
  for(const lang of ['en','zh']) {
    const target=resolve(root,localize(h.href,lang).split('#')[0]);
    if(!target.startsWith(root+sep)) throw new Error('The hero destination escapes the repository.');
    await access(target);
  }
  const index=args.indexOf('--hero-assets');
  if(index<0 || !args[index+1]) throw new Error('Pass --hero-assets /path/to/the/published-showreel-release.json.');
  const release=JSON.parse(await readFile(resolve(args[index+1]),'utf8'));
  const source='https://github.com/'+manifest.repository+'/releases/download/'+h.release+'/'+h.asset;
  const matching=(release.assets||[]).filter(asset=>asset.name===h.asset);
  if(release.draft!==false || release.tag_name!==h.release || matching.length!==1) throw new Error('A published hero Release with one matching GIF is required.');
  const asset=matching[0];
  if(asset.browser_download_url!==source || asset.size<20 || asset.content_type!=='image/gif' || asset.state!=='uploaded') throw new Error('The published hero GIF is missing or invalid.');
  return asset;
}
const hero=await heroAsset();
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
    const href=localize(panel.href,lang);
    return '<a href="'+escape(href)+'">\n  <img src="'+escape(assets.get(panel.id+'.gif').browser_download_url)+'" alt="'+escape(panel.alt)+'" width="100%" />\n</a>';
  });
  if(hero) blocks.unshift('<a href="'+escape(localize(manifest.hero.href,lang))+'">\n  <img src="'+escape(hero.browser_download_url)+'" alt="'+escape(manifest.hero.alt)+'" width="100%" />\n</a>');
  const body='<!-- Motion Skills: animated exhibition. Editable scenes and link map: studio/gallery/. -->\n\n<!-- github-gif-gallery:start -->\n'+blocks.join('\n\n')+'\n<!-- github-gif-gallery:end -->\n';
  await writeFile(join(root,name),body);
  console.log('Generated '+name+': '+blocks.length+' full-width GIF links.');
}
