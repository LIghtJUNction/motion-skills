import { access, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const start='<!-- github-gif-gallery:start -->', end='<!-- github-gif-gallery:end -->';
const anchorPattern=/<a href="([^"]+)">\s*<img src="([^"]+)" alt="([^"]+)" width="100%"\s*\/>\s*<\/a>/g;
const labels=[
  ['Motion Skills guide','动效技能指南'],['Installation','安装主技能'],
  ['Point-cloud sculpture','点云曲面重建'],['Spatial layers','空间分层'],
  ['Kinetic typography','字形构造与显影'],['Flow field','流场动效'],
  ['Semantic atlas','地图镜头'],['Palette montage','多视角蒙太奇'],
  ['Figure-ground inversion','图底反转'],['Cursor-led interaction','交互动效'],
  ['Causal motion','因果动效'],['Motion Skills director','主技能与创作流程'],
  ['Open studio','贡献指南']
];
const sections=[
  ['stories','Stories and performances','故事与表演'],
  ['material','Materials and light','材质与光影'],
  ['type','Type and language','字形与语言'],
  ['science','Math and computation','数学与计算']
];
const films=m=>[m.hero,...m.featured];
const releaseRoot=m=>'https://github.com/'+m.repository+'/releases/';
const download=(m,item,asset=item.asset)=>releaseRoot(m)+'download/'+item.release+'/'+asset;
const indexPath=(m,zh)=>zh?m.showcase.href_zh:m.showcase.href;
export const compactSource=m=>download(m,m.showcase);
export const isReleasePage=(m,item)=>item.href===releaseRoot(m)+'tag/'+item.release;
export function compactAnchor(m,zh=false){
  const alt=m.showcase.alt[zh?1:0];
  return '<a href="'+escape(download(m,m.showcase,m.showcase.film))+'">\n  <img src="'+escape(compactSource(m))+'" alt="'+escape(alt)+'" width="100%" />\n</a>';
}
export function localPanelHref(href,zh){
  if(!zh||!href)return href;
  if(href==='docs/guide.md#install-the-director')return 'docs/guide.zh-CN.md#安装主技能';
  return href.replace(/^docs\/(guide|showreel|math-film|language-film|loss-film|motion-studies|three-film)\.md(?=#|$)/,'docs/$1.zh-CN.md');
}
export function indexBody(m,zh){
  const link=(label,href)=>'['+label+']('+href+')';
  const relative=item=>{
    if(isReleasePage(m,item))return item.href;
    const href=localPanelHref(item.href,zh);
    return href.startsWith('docs/')?href.slice(5):'../'+href;
  };
  const title=zh?'Motion Skills 作品集':'Motion Skills films';
  const nav=zh?'[返回首页](../README.zh-CN.md) · [English](gallery-index.md)':'[Back to Motion Skills](../README.md) · [中文](gallery-index.zh-CN.md)';
  const blocks=['# '+title,nav];
  for(const film of [m.showcase,...m.showcaseArchive]){
    blocks.push([
      link('**'+film.titles[zh?1:0]+'**',download(m,film,film.film)),
      film.seconds+(zh?' 秒':' s'),
      link('GIF',download(m,film)),
      link(zh?'工程':'Source',download(m,film,film.source))
    ].join(' · '));
  }
  blocks.push(link(zh?'查看 22 张动图的合集（GIF）':'Watch the combined reel of 22 previews (GIF)',download(m,m.montage)));
  const entries=films(m);
  for(const item of entries){
    if(!sections.some(([id])=>item.section===id)||!item.titles?.[zh?1:0])throw new Error('Missing film section or title for '+item.asset);
  }
  for(const [section,en,cn] of sections){
    const list=entries.filter(item=>item.section===section);
    if(!list.length)continue;
    blocks.push('## '+(zh?cn:en),list.map(item=>'- '+link(item.titles[zh?1:0],relative(item))+' · '+link('GIF',download(m,item))).join('\n'));
  }
  blocks.push('## '+(zh?'制作方法':'Techniques'),link(zh?'查看 13 个动效示例的拼图（GIF）':'Watch the 13 studies together (GIF)',download(m,m.compact)));
  blocks.push(m.panels.map((p,i)=>'- '+link(labels[i][zh?1:0],relative(p))).join('\n'));
  return blocks.join('\n\n')+'\n';
}
export function replaceGalleryTail(html,m,zh){
  const i=html.indexOf(start),j=html.indexOf(end);
  if(i<0||j<i||html.indexOf(start,i+1)!==-1||html.indexOf(end,j+1)!==-1)throw new Error('Expected exactly one gallery region.');
  const region=html.slice(i+start.length,j);
  if(region.replace(anchorPattern,'').trim())throw new Error('Gallery contains additional content.');
  const anchors=[...region.matchAll(anchorPattern)];
  // Only replace media that still have an entry in this locale's index.
  const archive=new Map(films(m).map(item=>[download(m,item),localPanelHref(item.href,zh)]));
  archive.set(download(m,m.compact),zh?m.compact.href_zh:m.compact.href);
  const original=anchors.length===archive.size&&anchors.every(([,href,src])=>archive.get(src)===href&&archive.delete(src));
  const single=(href,src)=>anchors.length===1&&anchors[0][1]===href&&anchors[0][2]===src;
  const montage=single(indexPath(m,zh),download(m,m.montage));
  const current=single(download(m,m.showcase,m.showcase.film),compactSource(m));
  const archived=m.showcaseArchive.some(item=>single(download(m,item,item.film),download(m,item)));
  if(!original&&!montage&&!current&&!archived)throw new Error('Unexpected gallery. Refusing to remove unindexed media.');
  return html.slice(0,i+start.length)+'\n'+compactAnchor(m,zh)+'\n'+html.slice(j);
}
export async function writeCompactReadmes(root,m){
  const updates=[];
  for(const [file,zh] of [['README.md',false],['README.zh-CN.md',true]]){
    const path=resolve(root,file);
    const html=await readFile(path,'utf8');
    updates.push([path,replaceGalleryTail(html,m,zh)],[resolve(root,indexPath(m,zh)),indexBody(m,zh)]);
  }
  for(const [path,body] of updates)await writeFile(path,body);
}
// Only the paired counter and badge in the readmeter block are metadata.
const readmeter=/^<!-- readmeter:views -->\r?\n!\[README\]\(https:\/\/github\.com\/LIghtJUNction\/gh-readmeter\/releases\/download\/portfolio-readmeters\/(repo-\d+\.gif)\)!\[README views \(estimated\)\]\(https:\/\/img\.shields\.io\/(?:badge\/dynamic\/json\?|github\/downloads\/LIghtJUNction\/gh-readmeter\/portfolio-readmeters\/\1\.svg\?)[^()\s<>]+\)\r?\n<!-- \/readmeter:views -->$/m;
export async function checkCompactReadme(root,m,file,html){
  const zh=file==='README.zh-CN.md';
  const artwork=html.replace(readmeter, '');
  if(replaceGalleryTail(html,m,zh)!==html||[...html.matchAll(/<img\b/gi)].length!==1||/!\[[^\]]*\]/.test(artwork))
    throw new Error(file+': expected exactly one full-width linked GIF.');
  for(const name of [m.showcase.film,m.showcase.source]){
    if(!html.includes(']('+download(m,m.showcase,name)+')'))throw new Error(file+': missing download link for '+name);
  }
  const index=resolve(root,indexPath(m,zh));
  if(!index.startsWith(root+sep)||await readFile(index,'utf8')!==indexBody(m,zh))
    throw new Error(file+': linked index differs from manifest.');
  for(const p of m.panels)await access(resolve(root,localPanelHref(p.href,zh).split('#')[0]));
}
