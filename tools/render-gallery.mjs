#!/usr/bin/env node
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, rm, rename, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const get = (key, fallback) => { const i = args.indexOf('--' + key); return i < 0 ? fallback : args[i + 1]; };
const output = resolve(get('output', join(root, 'dist/gallery')));
const only = get('only', '').split(',').filter(Boolean);
const stillsOnly = args.includes('--stills');
const manifest = JSON.parse(await readFile(join(root, 'studio/gallery/manifest.json'), 'utf8'));
const require = createRequire(import.meta.url);
let canvasLibrary;
try { canvasLibrary = require('@napi-rs/canvas'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  canvasLibrary = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
const { createCanvas, GlobalFonts } = canvasLibrary;
const fonts = [
  [process.env.GALLERY_FONT || '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 'Gallery Sans'],
  [process.env.GALLERY_BOLD_FONT || '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 'Gallery Sans'],
  [process.env.GALLERY_MONO_FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 'Gallery Mono'],
];
for (const [path, family] of fonts) {
  if (!GlobalFonts.registerFromPath(path, family)) throw new Error('Required font not found: ' + path);
}
const width = Number(get('width', manifest.width));
const height = Math.round(width * manifest.height / manifest.width);
const fps = Number(get('fps', manifest.fps));
const frames = Math.round(manifest.duration * fps);
if (!Number.isInteger(width) || width < 320 || width > 2400 || !Number.isInteger(fps) || fps < 10 || fps > 50) throw new Error('Invalid width or frame rate.');
if (only.some(id => !manifest.panels.some(p => p.id === id))) throw new Error('Unknown panel in --only.');
await mkdir(output, { recursive: true });
const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
const selected = manifest.panels.filter(p => !only.length || only.includes(p.id));
const report = { release: manifest.release, source: execFileSync('git', ['rev-parse','HEAD'], {cwd:root,encoding:'utf8'}).trim(), width, height, fps, duration: manifest.duration, assets: [] };
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';

async function rawVideo(path, render) {
  const proc = spawn(ffmpeg, ['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','ffv1','-level','3','-threads','2',path], {stdio:['pipe','ignore','pipe']});
  let error = '', failed;
  proc.stderr.on('data', b => { error = (error+b).slice(-8192); });
  proc.stdin.on('error', e => { failed = e; });
  const ended = new Promise(done => { proc.once('close', code => done(code)); proc.once('error', e => { failed=e;done(-1); }); });
  try {
    for(let i=0;i<frames;i++) {
      if (failed || proc.exitCode !== null) throw new Error(error || 'Encoder stopped.');
      ctx.reset(); ctx.scale(width/1200,height/720); render(ctx,i/fps);
      if (!proc.stdin.write(canvas.data())) await Promise.race([once(proc.stdin,'drain'),ended]);
    }
    proc.stdin.end();
    const code = await ended;
    if (code !== 0 || failed) throw new Error(error || String(failed));
  } catch(e) { proc.stdin.destroy(); proc.kill('SIGTERM'); await ended; throw e; }
}
function run(options) { execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...options], {stdio:['ignore','ignore','pipe'], maxBuffer:1024*1024}); }

for(const panel of selected) {
  const module = await import(pathToFileURL(join(root,'studio/gallery',panel.module)).href);
  const render = module[panel.export];
  if(typeof render !== 'function') throw new Error('Missing render export for ' + panel.id);
  const sheet=createCanvas(720,432), sc=sheet.getContext('2d');
  for(let i=0;i<4;i++) {
    ctx.reset(); ctx.scale(width/1200,height/720);render(ctx,i*1.5);
    sc.drawImage(canvas,(i%2)*360,Math.floor(i/2)*216,360,216);
    if(i===0) await writeFile(join(output,panel.id+'.png'),canvas.toBuffer('image/png'));
  }
  await writeFile(join(output,panel.id+'-contact.png'),sheet.toBuffer('image/png'));
  if(stillsOnly) { console.log('Reviewed frames: '+panel.id);continue; }
  const movie=join(output,'.'+panel.id+'.mkv'), palette=join(output,'.'+panel.id+'-palette.png');
  const temp=join(output,'.'+panel.id+'.gif'), final=join(output,panel.id+'.gif');
  try {
    await rawVideo(movie,render);
    run(['-i',movie,'-vf','palettegen=max_colors='+(panel.colors||160)+':stats_mode=diff','-frames:v','1','-threads','1',palette]);
    run(['-i',movie,'-i',palette,'-lavfi','paletteuse=dither=none:diff_mode=rectangle','-threads','2','-loop','0',temp]);
    const size=(await stat(temp)).size;
    if(size>manifest.max_asset_bytes) throw new Error(panel.id+' exceeds the per-asset byte budget: '+size);
    await rename(temp,final);
    const bytes=await readFile(final);
    report.assets.push({name:panel.id+'.gif',size,sha256:createHash('sha256').update(bytes).digest('hex'),width,height,frames,duration:manifest.duration});
    console.log(panel.id+': '+(size/1048576).toFixed(2)+' MiB / '+frames+' frames');
  } finally { await Promise.all([movie,palette,temp].map(p=>rm(p,{force:true}))); }
}
if(!stillsOnly) {
  report.total_bytes=report.assets.reduce((n,a)=>n+a.size,0);
  if(report.total_bytes>manifest.max_total_bytes) throw new Error('Gallery exceeds its total byte budget.');
  await writeFile(join(output,only.length?'partial-manifest.json':'manifest.json'),JSON.stringify(report,null,2)+'\n');
  console.log('Total: '+(report.total_bytes/1048576).toFixed(2)+' MiB');
}
