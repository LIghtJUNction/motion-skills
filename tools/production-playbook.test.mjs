import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, cp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
function run(command, args, cwd = root, expected = 0) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  assert.equal(result.status, expected, `${command} ${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}
async function temporary(callback) {
  const directory = await mkdtemp(join(tmpdir(), 'motion-playbook-'));
  try { await callback(directory); }
  finally { await rm(directory, { recursive: true, force: true }); }
}

test('a standalone director runs new portable tools and pending auditions from bundled audio', async () => {
  await temporary(async directory => {
    const director = join(directory, 'director');
    await cp(join(root, 'skills/motion-skills'), director, { recursive: true });
    const listed = JSON.parse(run(process.execPath, ['scripts/list-skills.mjs'], director));
    const audio = listed.find(item => item.id === 'motion-sound-design');
    assert.equal(audio.source, 'bundled');
    const audioRoot = resolve(audio.package_root);
    assert.ok(audioRoot.startsWith(director + '/'));
    run('python3', ['-B', 'scripts/voice-audition-review.py', '--self-test'], audioRoot);
    const pending = JSON.parse(run('python3', ['-B', 'scripts/voice-audition-review.py', 'assets/voice-audition.example.json'], audioRoot, 2));
    assert.equal(pending.status, 'pending');
    assert.ok(pending.pending.includes('selection'));
    run('python3', ['-B', '-m', 'unittest', 'discover', '-s', 'references/production-tools', '-p', 'test_*.py'], director);
    run(process.execPath, ['scripts/vfx-compositing/smoke.mjs', join(directory, 'vfx')], director);
  });
});

test('real sound entry preserves outputs and existing mixer retains anchors, silence and decoded samples', async () => {
  await temporary(async directory => {
    const output = join(directory, 'sound');
    const entry = 'skills/motion-sound-design/scripts/sound-smoke.cjs';
    run(process.execPath, [entry, output]);
    const original = await readFile(join(output, 'mix.wav'));
    const repeated = spawnSync(process.execPath, [entry, output], { cwd: root, encoding: 'utf8' });
    assert.notEqual(repeated.status, 0);
    assert.match(repeated.stderr, /EEXIST/);
    assert.deepEqual(await readFile(join(output, 'mix.wav')), original);
    const independent = join(directory, 'second');
    run(process.execPath, [entry, independent]);
    assert.deepEqual(await readFile(join(independent, 'mix.wav')), original);
    const helper = 'skills/motion-sound-design/scripts/audio-plan.py';
    const args = ['--plan', join(output, 'plan.json'), '--mix', join(output, 'mix.json')];
    const compiled = JSON.parse(run('python3', ['-B', helper, 'compile', ...args]));
    assert.equal(compiled.total_samples, 144000);
    assert.deepEqual(compiled.cues.map(cue => cue.anchor_error_ms), [0, 0, 0]);
    assert.deepEqual(compiled.cues.map(cue => cue.at), [0.346, 1.396, 1.376]);
    const mixed = join(output, 'helper.wav');
    run('python3', ['-B', helper, 'render', ...args, '--out', mixed]);
    const decoded = join(output, 'helper.f32');
    run('ffmpeg', ['-v', 'error', '-nostdin', '-i', mixed, '-map', '0:a:0', '-f', 'f32le', '-c:a', 'pcm_f32le', decoded]);
    const pcm = await readFile(decoded);
    assert.equal(pcm.length, 144000 * 2 * 4);
    for (let frame = 0; frame < 144000; frame++) {
      for (let channel = 0; channel < 2; channel++) {
        const value = pcm.readFloatLE((frame * 2 + channel) * 4);
        assert.ok(Number.isFinite(value));
        // Sources and the direct mix are independently quantized to 16-bit PCM.
        const direct = original.readInt16LE(44 + (frame * 2 + channel) * 2) / 32768;
        assert.ok(Math.abs(value - direct) < 2 / 32768);
        if (frame >= 38400 && frame < 57600) assert.equal(value, 0);
      }
    }
    const aac = join(output, 'encoded.m4a');
    run('ffmpeg', ['-v', 'error', '-nostdin', '-i', mixed, '-c:a', 'aac', '-b:a', '128k', aac]);
    run('ffmpeg', ['-v', 'error', '-nostdin', '-i', aac, '-map', '0:a:0', '-f', 'null', '-']);
    const measurement = JSON.parse(run('python3', ['-B', helper, 'inspect', '--media', aac]));
    assert.equal(measurement.codec, 'aac');
    assert.equal(measurement.sample_rate, 48000);
    assert.equal(measurement.channels, 2);
    assert.equal(measurement.status, 'measured');
    assert.ok(Number.isFinite(measurement.true_peak_dbfs));
    assert.equal(measurement.listening_review.sound_alignment, 'not-reviewed');
  });
});
