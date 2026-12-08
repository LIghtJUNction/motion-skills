#!/usr/bin/env node
import { access, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeCompactReadmes, compactSource } from './compact-gallery-layout.mjs';
import { assertGalleryEligible } from './gallery-disposition.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest=JSON.parse(await readFile(join(root,'studio/gallery/manifest.json'),'utf8'));
assertGalleryEligible({release:manifest.release});
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const base='https://github.com/'+manifest.repository+'/releases/download/'+manifest.release+'/';
const args=process.argv.slice(2), pathArg=args.indexOf('--assets');
if(manifest.compact){
  if(pathArg<0||!args[pathArg+1])throw new Error('Pass --assets /path/to/published-release.json.');
  const published=JSON.parse(await readFile(resolve(args[pathArg+1]),'utf8'));
  assertGalleryEligible({release:published.tag_name,assets:published.assets});
  const c=manifest.compact;
  const assets=(published.assets||[]).filter(a=>a.name===c.asset);
  const a=assets[0];
  if(published.draft!==false||published.tag_name!==c.release||assets.length!==1||a.browser_download_url!==compactSource(manifest)||a.size<20||a.size>c.max_bytes||a.content_type!=='image/gif'||a.state!=='uploaded')throw new Error('Published compact gallery asset is missing or invalid.');
  await writeCompactReadmes(root,manifest);
  console.log('Updated both READMEs: one animated skill mosaic; featured films preserved.');
  process.exit(0);
}

const localize=(href,lang)=> {
  if(lang==='zh' && href==='docs/guide.md') return 'docs/guide.zh-CN.md';
  if(lang==='zh' && href.startsWith('docs/guide.md#install')) return 'docs/guide.zh-CN.md#安装主技能';
  if(lang==='zh' && (href==='docs/showreel.md' || href.startsWith('docs/showreel.md#'))) return href.replace('docs/showreel.md','docs/showreel.zh-CN.md');
  if(lang==='zh' && (href==='docs/math-film.md' || href.startsWith('docs/math-film.md#'))) return href.replace('docs/math-film.md','docs/math-film.zh-CN.md');
  if(lang==='zh' && (href==='docs/language-film.md' || href.startsWith('docs/language-film.md#'))) return href.replace('docs/language-film.md','docs/language-film.zh-CN.md');
  if(lang==='zh' && (href==='docs/motion-studies.md' || href.startsWith('docs/motion-studies.md#'))) return href.replace('docs/motion-studies.md','docs/motion-studies.zh-CN.md');
  if(lang==='zh' && (href==='docs/three-film.md' || href?.startsWith('docs/three-film.md#'))) return href.replace('docs/three-film.md','docs/three-film.zh-CN.md');
  return href;
};
async function filmAsset(h, release) {
  if(!h || typeof h!=='object' || Array.isArray(h)
    || typeof h.release!=='string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(h.release)
    || h.release.toLowerCase()==='latest' || h.release.startsWith('untagged-')
    || typeof h.asset!=='string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*\.gif$/.test(h.asset)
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
  const source='https://github.com/'+manifest.repository+'/releases/download/'+h.release+'/'+h.asset;
  const matching=(release?.assets||[]).filter(asset=>asset.name===h.asset);
  if(release?.draft!==false || release.tag_name!==h.release || matching.length!==1) throw new Error('A published hero Release with one matching GIF is required.');
  const asset=matching[0];
  if(asset.browser_download_url!==source || asset.size<20 || asset.content_type!=='image/gif' || asset.state!=='uploaded') throw new Error('The published hero GIF is missing or invalid.');
  return asset;
}
// --featured-assets accepts one published Release object or an array of Release objects.
async function releaseInput(flag) {
  const index=args.indexOf(flag);
  if(index<0 || !args[index+1]) throw new Error('Pass '+flag+' /path/to/published-release.json.');
  return JSON.parse(await readFile(resolve(args[index+1]),'utf8'));
}
const films=[];
if(manifest.hero!==undefined) films.push({film:manifest.hero,asset:await filmAsset(manifest.hero,await releaseInput('--hero-assets'))});
const featured=manifest.featured??[];
if(!Array.isArray(featured)) throw new Error('featured must be an array.');
if(featured.length) {
  const input=await releaseInput('--featured-assets');
  const releases=Array.isArray(input)?input:[input];
  for(const film of featured) {
    const matches=releases.filter(r=>r.tag_name===film.release);
    if(matches.length!==1) throw new Error('Exactly one published Release is required for '+film.release);
    films.push({film,asset:await filmAsset(film,matches[0])});
  }
}
if(pathArg<0 || !args[pathArg+1]) throw new Error('Pass --assets /path/to/published-release.json from the GitHub Releases API.');
const published=JSON.parse(await readFile(resolve(args[pathArg+1]),'utf8'));
assertGalleryEligible({release:published.tag_name,assets:published.assets});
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
  blocks.unshift(...films.map(({film,asset})=>'<a href="'+escape(localize(film.href,lang))+'">\n  <img src="'+escape(asset.browser_download_url)+'" alt="'+escape(film.alt)+'" width="100%" />\n</a>'));
  const body='```bash\nnpx skills add LIghtJUNction/motion-skills --skill motion-skills --global\n```\n\n<!-- Motion Skills: animated exhibition. Editable scenes and link map: studio/gallery/. -->\n\n<!-- github-gif-gallery:start -->\n'+blocks.join('\n\n')+'\n<!-- github-gif-gallery:end -->\n';
  await writeFile(join(root,name),body);
  console.log('Generated '+name+': '+blocks.length+' full-width GIF links.');
}
