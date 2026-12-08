#!/usr/bin/env node
/** Repository entry point for the original score and its shared event clock. */
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validatePlan} from '../skills/motion-skills/scripts/production-plan.mjs';
import {writeScore} from '../studio/showreel/score.mjs';

export async function renderScore({planPath, outputPath, reportPath}) {
  const plan = JSON.parse(await readFile(resolve(planPath), 'utf8'));
  const validation = validatePlan(plan);
  if (!validation.valid) throw new Error(validation.errors.join('\n'));
  if (plan.video.audio === 'forbidden') throw new Error('The plan forbids audio.');
  const result = writeScore(plan, outputPath);
  const destination = resolve(reportPath || outputPath.replace(/\.wav$/i, '') + '.json');
  await mkdir(dirname(destination), {recursive: true});
  await writeFile(destination, JSON.stringify(result, null, 2) + '\n');
  return {output: result.output, report: destination, duration: result.duration,
    sample_rate: result.sampleRate, channels: result.channels,
    peak_dbfs: result.peakDbFS, listening_review_performed: false};
}

async function main(args) {
  if (args.includes('--help')) { console.log('node tools/showreel-score.mjs --plan PLAN.json --output SCORE.wav [--report REPORT.json]'); return; }
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i], value = args[++i];
    if (!['--plan', '--output', '--report'].includes(flag) || !value || value.startsWith('--')) throw new Error(`Unknown or incomplete option: ${flag}`);
    options[flag.slice(2)] = value;
  }
  if (!options.plan || !options.output || !/\.wav$/i.test(options.output)) throw new Error('--plan and a .wav --output are required.');
  console.log(JSON.stringify(await renderScore({planPath: options.plan, outputPath: options.output, reportPath: options.report}), null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
