import { mkdirSync, readFileSync, writeFileSync, unlinkSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { pipeline } from 'node:stream/promises';
import { compilePlan } from '../../scripts/production-plan.mjs';
import { exposureTimes } from '../../scripts/shutter.mjs';
import { pictureClock } from './clock.mjs';

const [dir, flag] = process.argv.slice(2);
if (!dir || process.argv.length > 4 || (flag && flag !== '--draft')) {
  throw new Error('Usage: node render.mjs NEW_DIRECTORY [--draft]');
}
const draft = flag === '--draft';
const out = resolve(dir);
const here = dirname(fileURLToPath(import.meta.url));
const local = name => join(here, name);
const path = name => join(out, name);
const env = { ...process.env, OPENBLAS_NUM_THREADS: '1',
  OMP_NUM_THREADS: process.env.OMP_NUM_THREADS || String(Math.max(1, Math.min(7, availableParallelism() - 2))) };
const run = (tool, args) => execFileSync(tool, args, { env, stdio: 'inherit' });
const [width, height, fps, samples] = draft ? [960,480,24,1] : [1920,960,48,2];
const event = (id, at) => ({ id, at, kind: 'picture' });
const plan = {
  schema_version: 1,
  video: { width, height, fps, duration: 28, codec: 'h264', pixel_format: 'yuv420p', audio: 'required' },
  shots: [
    { id: 'iris', start: 0, end: 5.5, purpose: 'Locate the ring on a wing',
      focal_subject: 'An eyespot', camera_reason: 'Pull focus from scales to the entire butterfly' },
    { id: 'transit', start: 5.5, end: 16, purpose: 'Carry the flock across the sun',
      focal_subject: 'The disappearing disc', camera_reason: 'Move with the swarm until totality' },
    { id: 'eclosion', start: 16, end: 24, purpose: 'Unfold two wings from the corona',
      focal_subject: 'Moving scales', camera_reason: 'Back away as the wings open' },
    { id: 'return', start: 24, end: 28, purpose: 'Bring the smallest butterfly back',
      focal_subject: 'The gap between the words', camera_reason: 'Hold the last formation' }
  ],
  events: [event('open',3.72),event('rush',5.97),event('diamond',13.12),event('rupture',15.96),
    event('wings',20),event('scatter',23.99),event('signature',25.95)],
  sound_cues: [], text: [{ id: 'credit', text: 'MOTION SKILLS', enter: 23.88,
    readable_from: 26.37, readable_until: 27.49, exit: 28, min_hold: 1,
    bounds: {x:width*.17,y:height*.43,width:width*.66,height:height*.14} }]
};
plan.sound_cues = plan.events.map(({ id }) => ({ id: id + '-accent', event: id }));
const compiled = compilePlan(plan);
mkdirSync(out);
writeFileSync(path('plan.json'), JSON.stringify(plan,null,2)+'\n');
run('python3', [local('score.py'),out]);
run('python3', [local('../../resources/techniques/abstract-field-sculpture/scripts/music_lanes.py'),
  path('music.wav'), path('lanes.json')]);
run('python3', [local('scales.py'),out]);
const clock = pictureClock(JSON.parse(readFileSync(path('lanes.json'),'utf8')));
const times = Array.from({length:compiled.frameCount}, (_, i) =>
  draft ? [i/fps] : exposureTimes(i, compiled, samples)).flat();
writeFileSync(path('clock.txt'),times.map(clock).join('\n')+'\n');
run(process.env.CXX || 'g++', ['-O3','-ffast-math','-fopenmp','-std=c++17',local('film.cpp'),'-o',path('film')]);

const encoder = spawn('ffmpeg',['-v','error','-nostdin','-n','-f','rawvideo','-pixel_format','rgb24',
  '-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0','-i',path('music.wav'),
  '-map','0:v','-map','1:a','-filter_threads','2','-vf','scale=out_color_matrix=bt709,format=yuv420p',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-threads','4',
  '-preset',draft?'veryfast':'medium','-crf',draft?'18':'15','-maxrate','24M','-bufsize','44M',
  '-c:a','aac','-b:a','256k','-movflags','+faststart','-metadata','title=UMBRA · Motion Skills',path('work.mp4')],
  {stdio:['pipe','ignore','inherit']});
const renderer = spawn(path('film'), [String(width),String(height),path('wing.bin'),path('clock.txt'),String(samples)],
  {env, stdio:['ignore','pipe','inherit']});
const success = async child => {
  const [code, signal] = await once(child,'close');
  if (code !== 0) throw new Error(child.spawnfile + ' exited with ' + (signal || code));
};
try {
  await Promise.all([success(encoder),success(renderer),pipeline(renderer.stdout,encoder.stdin)]);
} catch (error) {
  renderer.kill(); encoder.kill(); throw error;
}
const frames = execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames',
  '-of','csv=p=0',path('work.mp4')],{encoding:'utf8'});
if (Number(frames) !== compiled.frameCount) throw new Error('Incomplete frame stream');
for (const file of ['film','wing.bin']) unlinkSync(path(file));
renameSync(path('work.mp4'),path('Umbra.mp4'));
console.log(path('Umbra.mp4'));
