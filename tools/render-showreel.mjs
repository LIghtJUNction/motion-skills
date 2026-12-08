#!/usr/bin/env node
/** Export From a Line; generated media stays in the ignored dist directory. */
import {mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn, execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname, resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {plan} from '../studio/showreel/plan.mjs';
import {compilePlan} from '../skills/motion-skills/scripts/production-plan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist/showreel');
const release = 'showreel-2026-12-08-v3';
const sourcePaths = ['studio/showreel', 'tools/render-showreel.mjs', 'tools/showreel-score.mjs',
  'tools/plan-showreel.mjs', 'tools/check-showreel.mjs', 'tools/check-curation.mjs', 'skills/motion-skills/scripts/check-curation.mjs',
  'tools/publish-showreel.py', '.github/workflows/showreel-release.yml'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function run(command, args) {
  return new Promise((yes, no) => {
    const child = spawn(command, args, {cwd: root, stdio: 'inherit'});
    child.on('error', no); child.on('close', code => code === 0 ? yes() : no(new Error(`${command} exited ${code}`)));
  });
}
function committedSource() {
  const changed = execFileSync('git', ['status', '--porcelain', '--untracked-files=all', '--', ...sourcePaths], {cwd: root, encoding: 'utf8'});
  if (changed.trim()) throw new Error('Commit the film source and tooling before creating a release manifest.');
  return execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
}

/** Bind existing reviewed media to the current clean source without re-encoding it. */
export async function writeManifest(directory = out) {
  const source = committedSource(), assets = [];
  for (const name of ['motion-skills-film.mp4', 'motion-skills-film.gif']) {
    const bytes = await readFile(resolve(directory, name));
    assets.push({name, size: bytes.length, sha256: hash(bytes)});
  }
  if (assets.some(a => !a.size) || assets[1].size > 20 * 1024 * 1024) throw new Error('Empty media or a GIF over the 20 MiB publication budget.');
  const probe = JSON.parse(execFileSync(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error',
    '-show_entries', 'format=duration,size:stream=index,codec_type,codec_name,width,height,pix_fmt,avg_frame_rate,duration,nb_frames,sample_rate,channels',
    '-of', 'json', resolve(directory, 'motion-skills-film.mp4')], {encoding: 'utf8'}));
  const manifest = {schema_version: 1, repository: 'LIghtJUNction/motion-skills', release,
    source, title: plan.title, video: plan.video, frames: Math.round(plan.video.duration * Number(plan.video.fps)),
    preview: {duration: 16, width: 960, height: 540, fps: 15, frames: 240, source_fps: 30, full_film: false, silent: true},
    typography: {name: 'Space Grotesk', weight: 600, representation: 'baked vector outlines',
      license: 'OFL-1.1', license_path: 'studio/showreel/SpaceGrotesk-OFL.txt', font_binary_in_assets: false},
    techniques: [...new Set(plan.shots.flatMap(s => [s.primary, ...s.supports]))],
    shots: plan.shots.length, passages: plan.sections.map(s => ({id: s.id, start: s.start, end: s.end, purpose: s.purpose})),
    review_record: 'studio/showreel/curation.json', encoded_media: probe, assets};
  await writeFile(resolve(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

async function proof(compiled) {
  const require = createRequire(import.meta.url);
  let Canvas; try { Canvas = require('@napi-rs/canvas'); }
  catch { Canvas = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas')); }
  const {render} = await import('../studio/showreel/film.mjs');
  const folder = resolve(out, 'proof'); await mkdir(folder, {recursive: true});
  const canvas = Canvas.createCanvas(1280, 720), ctx = canvas.getContext('2d');
  const samples = plan.shots.map(s => ({id: s.id, seconds: (s.start + s.end) / 2}));
  const sheet = Canvas.createCanvas(1600, Math.ceil(samples.length / 4) * 252), sc = sheet.getContext('2d');
  sc.fillStyle = '#f3f0e8'; sc.fillRect(0, 0, sheet.width, sheet.height);
  for (const [i, sample] of samples.entries()) {
    ctx.reset(); render(ctx, sample.seconds, canvas.width, canvas.height);
    await writeFile(resolve(folder, `${sample.id}.png`), canvas.toBuffer('image/png'));
    const x = i % 4 * 400, y = Math.floor(i / 4) * 252;
    sc.drawImage(canvas, x, y, 400, 225); sc.fillStyle = '#171819'; sc.font = '13px DejaVu Sans';
    sc.fillText(`${sample.id}  ${sample.seconds.toFixed(2)} s`, x + 8, y + 245);
  }
  await writeFile(resolve(folder, 'contact-sheet.png'), sheet.toBuffer('image/png'));
  console.log(JSON.stringify({source_proof_frames: samples.length, planned_encoded_samples: compiled.samples.length, folder}));
}

async function main(args) {
  if (args.some(a => !['--preview', '--proof', '--help'].includes(a))) throw new Error('Use --preview, --proof or --help.');
  if (args.includes('--help')) { console.log('node tools/render-showreel.mjs [--preview | --proof]\nDefault: 44-second 1080p film, 16-second GIF, manifest and encoded-frame inspection.'); return; }
  if (args.includes('--preview') && args.includes('--proof')) throw new Error('Choose one working output mode.');
  process.chdir(root); await mkdir(out, {recursive: true});
  const compiled = compilePlan(plan), serialized = JSON.parse(await readFile(resolve(root, 'studio/showreel/plan.json'), 'utf8'));
  if (JSON.stringify(serialized) !== JSON.stringify(plan)) throw new Error('Run node tools/plan-showreel.mjs to refresh the shared plan.');
  if (args.includes('--proof')) { await proof(compiled); return; }
  if (!args.includes('--preview')) committedSource();
  const audio = resolve(out, 'score.wav');
  await run(process.execPath, ['tools/showreel-score.mjs', '--plan', 'studio/showreel/plan.json', '--output', audio]);
  if (args.includes('--preview')) {
    await run(process.execPath, ['studio/showreel/render.mjs', '--width', '960', '--height', '540', '--fps', '30', '--audio', audio, '--output', resolve(out, 'preview.mp4')]);
    return;
  }
  await run(process.execPath, ['studio/showreel/render.mjs', '--width', '1920', '--height', '1080', '--fps', '30', '--audio', audio,
    '--preset', 'medium', '--crf', '18', '--output', resolve(out, 'motion-skills-film.mp4')]);
  await run(process.execPath, ['studio/showreel/render.mjs', '--hero', '--width', '960', '--height', '540', '--fps', '30', '--duration', '16', '--output', resolve(out, 'hero-source.mp4')]);
  await run(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', resolve(out, 'hero-source.mp4'),
    '-filter_complex', 'fps=15,split[scene][colors];[colors]palettegen=stats_mode=diff:max_colors=128[palette];[scene][palette]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle',
    '-loop', '0', resolve(out, 'motion-skills-film.gif')]);
  const manifest = await writeManifest();
  const reviewFolder = await mkdtemp(resolve(out, 'review-'));
  await run(process.execPath, ['skills/motion-skills/scripts/inspect-delivery.mjs', '--video', resolve(out, 'motion-skills-film.mp4'),
    '--plan', 'studio/showreel/plan.json', '--out', resolve(reviewFolder, 'inspection')]);
  console.log(JSON.stringify({source: manifest.source, assets: manifest.assets, review_record: manifest.review_record}, null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
