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
export const compactSource=m=>'https://github.com/'+m.repository+'/releases/download/'+m.compact.release+'/'+m.compact.asset;
export function compactAnchor(m,zh=false){
  const href=zh?m.compact.href_zh:m.compact.href;
  const alt=zh?'十三种动态视觉研究，点击打开技能索引。':'Thirteen animated visual studies. Open the linked skill index.';
  return '<a href="'+escape(href)+'">\n  <img src="'+escape(compactSource(m))+'" alt="'+escape(alt)+'" width="100%" />\n</a>';
}
export function localPanelHref(href,zh){
  if(zh&&href==='docs/guide.md')return 'docs/guide.zh-CN.md';
  if(zh&&href==='docs/guide.md#install-the-director')return 'docs/guide.zh-CN.md#安装主技能';
  return href;
}
export function indexBody(m,zh){
  const lines=m.panels.map((p,i)=>{
    const href=localPanelHref(p.href,zh);
    return '- ['+labels[i][zh?1:0]+']('+ (href.startsWith('docs/')?href.slice(5):'../'+href)+')';
  });
  return '# '+(zh?'动效技能索引':'Motion Skills index')+'\n\n'+(zh?'拼图保留了十三个原始动态研究。点击下方链接进入对应的技能或指南。':'The mosaic preserves all thirteen original motion studies. Open the corresponding technique or guide below.')+'\n\n'+lines.join('\n')+'\n';
}
export function replaceGalleryTail(html,m,zh){
  const i=html.indexOf(start),j=html.indexOf(end);
  if(i<0||j<i||html.indexOf(start,i+1)!==-1||html.indexOf(end,j+1)!==-1)throw new Error('Expected exactly one gallery region.');
  const region=html.slice(i+start.length,j);
  const anchors=[...region.matchAll(anchorPattern)];
  const old='https://github.com/'+m.repository+'/releases/download/'+m.release+'/';
  const compactPrefix='https://github.com/'+m.repository+'/releases/download/';
  const compactEdition=a=>a[2].startsWith(compactPrefix)&&/^gallery-compact-[A-Za-z0-9._-]+\/motion-skills-grid\.gif$/.test(a[2].slice(compactPrefix.length));
  const first=anchors.findIndex(a=>a[2].startsWith(old)||compactEdition(a));
  if(first<0)throw new Error('No existing skill gallery found; refusing to replace films.');
  const tail=anchors.slice(first);
  const expected=m.panels.map(p=>old+p.id+'.gif');
  const isOld=tail.length===expected.length&&tail.every((a,n)=>a[2]===expected[n]&&a[1]===localPanelHref(m.panels[n].href,zh));
  const isCompact=tail.length===1&&compactEdition(tail[0])&&tail[0][1]===(zh?m.compact.href_zh:m.compact.href);
  if(!isOld&&!isCompact)throw new Error('Unexpected gallery tail; refusing to remove unknown media.');
  if(region.slice(tail[0].index).replace(anchorPattern,'').trim())throw new Error('Gallery tail contains unexpected content.');
  return html.slice(0,i+start.length+tail[0].index)+compactAnchor(m,zh)+'\n'+html.slice(j);
}
export async function writeCompactReadmes(root,m){
  for(const [file,zh] of [['README.md',false],['README.zh-CN.md',true]]){
    const path=resolve(root,file);
    const html=await readFile(path,'utf8');
    await writeFile(path,replaceGalleryTail(html,m,zh));
    await writeFile(resolve(root,zh?m.compact.href_zh:m.compact.href),indexBody(m,zh));
  }
}
export async function checkCompactReadme(root,m,file,html,films){
  const zh=file==='README.zh-CN.md';
  if(replaceGalleryTail(html,m,zh)!==html)throw new Error(file+': expected the one compact gallery anchor.');
  const anchors=[...html.matchAll(anchorPattern)];
  if(anchors.length!==[...html.matchAll(/<img\s+[^>]+>/g)].length)throw new Error(file+': all images must be full-width linked GIFs.');
  const prefix='https://github.com/'+m.repository+'/releases/';
  for(const a of anchors){
    if(!a[2].startsWith(prefix+'download/')||!a[2].endsWith('.gif'))throw new Error(file+': non-fixed GIF source.');
    if(a[1].startsWith(prefix+'tag/')){
      if(a[2].slice((prefix+'download/').length).split('/')[0]!==a[1].slice((prefix+'tag/').length))throw new Error(file+': film tag differs from source.');
    }else{
      const target=resolve(root,a[1].split('#')[0]);
      if(!target.startsWith(root+sep))throw new Error(file+': invalid navigation target.');
      await access(target);
    }
  }
  for(const f of films)if(!anchors.some(a=>a[2]===f.source))throw new Error(file+': missing configured featured film '+f.source);
  const index=resolve(root,zh?m.compact.href_zh:m.compact.href);
  if(await readFile(index,'utf8')!==indexBody(m,zh))throw new Error(file+': linked index differs from manifest.');
  for(const p of m.panels)await access(resolve(root,localPanelHref(p.href,zh).split('#')[0]));
}
