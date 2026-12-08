#!/usr/bin/env node
/** Serialize the film's one executable plan and validate its inspection coverage. */
import {writeFile} from 'node:fs/promises';
import {plan} from '../studio/showreel/plan.mjs';
import {compilePlan} from '../skills/motion-skills/scripts/production-plan.mjs';

const compiled = compilePlan(plan);
await writeFile(new URL('../studio/showreel/plan.json', import.meta.url), JSON.stringify(plan, null, 2) + '\n');
console.log(JSON.stringify({title: plan.title, duration: compiled.video.duration,
  frames: compiled.frameCount, shots: plan.shots.length, passages: plan.sections.length,
  inspection_samples: compiled.samples.length}, null, 2));
